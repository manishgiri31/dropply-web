import Redis from "ioredis";

let client: Redis | null | undefined;
let warnedOffline = false;

/**
 * Lazily creates a shared ioredis client when REDIS_URL is configured.
 * Fails gracefully in local development if Redis is offline — never crashes
 * the process or floods logs with unhandled error events.
 */
export function getRedis(): Redis | null {
  if (client !== undefined) return client;

  const url = process.env.REDIS_URL?.trim();
  if (!url || /^your_|^replace_with/i.test(url)) {
    client = null;
    return client;
  }

  const isDev = process.env.NODE_ENV !== "production";

  client = new Redis(url, {
    lazyConnect: true,
    maxRetriesPerRequest: 1,
    enableOfflineQueue: false,
    connectTimeout: 1500,
    commandTimeout: 1000,
    retryStrategy: (times) => {
      // Stop retrying quickly in local dev if Redis isn't running
      if (isDev && times > 2) return null;
      return Math.min(times * 500, 3000);
    },
  });

  client.on("error", (err) => {
    if (isDev) {
      if (!warnedOffline) {
        warnedOffline = true;
        console.warn("[Redis] Offline in local dev — falling back to in-memory cache:", err.message);
      }
      return;
    }
    console.error("[Redis] connection error:", err.message);
  });

  client.on("ready", () => {
    warnedOffline = false;
  });

  // Initiate connection without letting rejection become an unhandled promise rejection
  client.connect().catch(() => {
    // Error listener above already logged gracefully
  });

  return client;
}

/** Safe Redis GET that returns null whenever Redis is unconfigured or offline. */
export async function safeRedisGet(key: string): Promise<string | null> {
  const redis = getRedis();
  if (!redis || redis.status !== "ready") return null;
  try {
    return await redis.get(key);
  } catch {
    return null;
  }
}

/** Safe Redis SET that no-ops gracefully whenever Redis is unconfigured or offline. */
export async function safeRedisSet(
  key: string,
  value: string,
  ttlSeconds?: number
): Promise<boolean> {
  const redis = getRedis();
  if (!redis || redis.status !== "ready") return false;
  try {
    if (ttlSeconds && ttlSeconds > 0) {
      await redis.set(key, value, "EX", ttlSeconds);
    } else {
      await redis.set(key, value);
    }
    return true;
  } catch {
    return false;
  }
}

/** Safe Redis DEL that no-ops gracefully whenever Redis is unconfigured or offline. */
export async function safeRedisDel(key: string): Promise<void> {
  const redis = getRedis();
  if (!redis || redis.status !== "ready") return;
  try {
    await redis.del(key);
  } catch {
    // Swallow cleanly when Redis is unreachable
  }
}

export type RedisStatus =
  | { status: "ok"; latencyMs: number }
  | { status: "disabled" }
  | { status: "error"; latencyMs: number; reason: string };

function waitUntilReady(redis: Redis, timeoutMs: number): Promise<void> {
  if (redis.status === "ready") return Promise.resolve();
  return new Promise((resolve) => {
    const onReady = () => {
      clearTimeout(timer);
      resolve();
    };
    const timer = setTimeout(() => {
      redis.removeListener("ready", onReady);
      resolve();
    }, timeoutMs);
    redis.once("ready", onReady);
  });
}

export async function checkRedis(timeoutMs = 1500): Promise<RedisStatus> {
  const redis = getRedis();
  if (!redis) return { status: "disabled" };

  const started = Date.now();
  try {
    await waitUntilReady(redis, timeoutMs);
    if (redis.status !== "ready") {
      return { status: "error", latencyMs: Date.now() - started, reason: "unreachable" };
    }
    const reply = await redis.ping();
    if (reply !== "PONG") {
      return { status: "error", latencyMs: Date.now() - started, reason: "unexpected-reply" };
    }
    return { status: "ok", latencyMs: Date.now() - started };
  } catch {
    return { status: "error", latencyMs: Date.now() - started, reason: "unreachable" };
  }
}
