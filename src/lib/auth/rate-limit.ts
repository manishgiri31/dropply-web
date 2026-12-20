import { NextRequest, NextResponse } from "next/server";
import type Redis from "ioredis";
import { getRedis } from "@/lib/redis";

export const UNKNOWN_IP = "unknown";

export function getClientIP(req: NextRequest): string {
  const cf = req.headers.get("cf-connecting-ip")?.trim();
  if (cf) return cf;
  const xff = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim();
  if (xff) return xff;
  const realIp = req.headers.get("x-real-ip")?.trim();
  if (realIp) return realIp;
  return UNKNOWN_IP;
}

const memoryStore = new Map<string, { count: number; resetAt: number }>();

const cleanupInterval = setInterval(() => {
  const now = Date.now();
  memoryStore.forEach((entry, key) => {
    if (entry.resetAt < now) memoryStore.delete(key);
  });
}, 5 * 60 * 1000);
if (typeof cleanupInterval.unref === "function") cleanupInterval.unref();

function checkInMemory(
  key: string,
  maxRequests: number,
  windowSeconds: number
): { allowed: boolean; retryAfterSeconds: number } {
  const now = Date.now();
  const entry = memoryStore.get(key);

  if (!entry || entry.resetAt < now) {
    memoryStore.set(key, { count: 1, resetAt: now + windowSeconds * 1000 });
    return { allowed: true, retryAfterSeconds: windowSeconds };
  }

  const retryAfterSeconds = Math.max(
    1,
    Math.ceil((entry.resetAt - now) / 1000)
  );
  if (entry.count >= maxRequests) return { allowed: false, retryAfterSeconds };
  entry.count += 1;
  return { allowed: true, retryAfterSeconds };
}

// Atomic fixed-window increment-and-expire in Redis
const RATE_LIMIT_SCRIPT = `
local current = redis.call("INCR", KEYS[1])
if current == 1 then
  redis.call("EXPIRE", KEYS[1], ARGV[1])
end
return current
`;

export type FailMode = "open" | "closed";

function waitForReady(redis: Redis): Promise<void> {
  if (redis.status === "ready") return Promise.resolve();
  if (redis.status === "end" || redis.status === "close") {
    return Promise.resolve();
  }
  return new Promise((resolve) => {
    const onDone = () => {
      clearTimeout(timer);
      redis.removeListener("ready", onDone);
      redis.removeListener("error", onDone);
      resolve();
    };
    const timer = setTimeout(onDone, 250);
    redis.once("ready", onDone);
    redis.once("error", onDone);
  });
}

export async function checkRateLimit(
  key: string,
  opts: { max: number; windowSeconds: number; failMode?: FailMode }
): Promise<{ allowed: boolean; retryAfterSeconds: number }> {
  const { max, windowSeconds, failMode = "open" } = opts;
  const redis = getRedis();

  if (!redis) {
    return checkInMemory(key, max, windowSeconds);
  }

  if (redis.status !== "ready") {
    await waitForReady(redis);
  }

  // Strictly check redis.status === "ready" before calling redis.eval(...)
  if (redis.status !== "ready") {
    if (failMode === "closed" && process.env.NODE_ENV === "production") {
      return { allowed: false, retryAfterSeconds: windowSeconds };
    }
    return checkInMemory(key, max, windowSeconds);
  }

  try {
    const count = (await redis.eval(
      RATE_LIMIT_SCRIPT,
      1,
      `ratelimit:${key}`,
      windowSeconds
    )) as number;
    return { allowed: count <= max, retryAfterSeconds: windowSeconds };
  } catch (err) {
    if (process.env.NODE_ENV === "production") {
      console.error("[RateLimit] Redis error:", err instanceof Error ? err.message : String(err));
      if (failMode === "closed") {
        return { allowed: false, retryAfterSeconds: windowSeconds };
      }
    }
    return checkInMemory(key, max, windowSeconds);
  }
}

export async function checkIPRateLimit(
  ip: string,
  maxRequests = 10,
  windowSeconds = 60
): Promise<boolean> {
  if (ip === UNKNOWN_IP) return true;
  const { allowed } = await checkRateLimit(`ip:${ip}`, {
    max: maxRequests,
    windowSeconds,
    failMode: "open",
  });
  return allowed;
}

export const RATE_LIMITS = {
  OTP_SEND: {
    perIdentifierBurst: { max: 1, windowSeconds: 30, failMode: "open" as FailMode },
    perIdentifier: { max: 3, windowSeconds: 10 * 60, failMode: "open" as FailMode },
    perIP: { max: 10, windowSeconds: 60 * 60, failMode: "open" as FailMode },
  },
  OTP_VERIFY: {
    perIdentifier: { max: 5, windowSeconds: 10 * 60, failMode: "open" as FailMode },
    perIP: { max: 20, windowSeconds: 10 * 60, failMode: "open" as FailMode },
  },
  LOGIN: {
    perIdentifier: { max: 5, windowSeconds: 15 * 60, failMode: "open" as FailMode },
    perIP: { max: 10, windowSeconds: 15 * 60, failMode: "open" as FailMode },
  },
  ORDER_CREATE: {
    perIdentifier: { max: 20, windowSeconds: 60 * 60, failMode: "open" as FailMode },
    perIP: { max: 30, windowSeconds: 60 * 60, failMode: "open" as FailMode },
  },
  ORDER_CANCEL: {
    perIdentifier: { max: 15, windowSeconds: 60 * 60, failMode: "open" as FailMode },
    perIP: { max: 30, windowSeconds: 60 * 60, failMode: "open" as FailMode },
  },
  PUBLIC_API: {
    perIP: { max: 120, windowSeconds: 60, failMode: "open" as FailMode },
  },
};

export type RateLimitClass = keyof typeof RATE_LIMITS;

export async function enforceRateLimit(
  req: NextRequest,
  cls: RateLimitClass,
  identifier?: string
): Promise<NextResponse | null> {
  const budget = RATE_LIMITS[cls];
  const ip = getClientIP(req);
  const checks: Promise<{ allowed: boolean; retryAfterSeconds: number }>[] = [];

  if (ip !== UNKNOWN_IP) {
    checks.push(checkRateLimit(`rl:${cls}:ip:${ip}`, budget.perIP));
  }
  if ("perIdentifier" in budget && budget.perIdentifier && identifier) {
    checks.push(
      checkRateLimit(`rl:${cls}:id:${identifier}`, budget.perIdentifier)
    );
  }
  if ("perIdentifierBurst" in budget && budget.perIdentifierBurst && identifier) {
    checks.push(
      checkRateLimit(`rl:${cls}:id-burst:${identifier}`, budget.perIdentifierBurst)
    );
  }

  const results = await Promise.all(checks);
  const blocked = results.find((r) => !r.allowed);
  if (!blocked) return null;

  const seconds = Math.max(1, Math.ceil(blocked.retryAfterSeconds));
  return NextResponse.json(
    {
      error: `Too many requests. Please try again in ${seconds}s.`,
      code: "RATE_LIMITED",
      retryAfterSeconds: seconds,
    },
    { status: 429, headers: { "Retry-After": String(seconds) } }
  );
}
