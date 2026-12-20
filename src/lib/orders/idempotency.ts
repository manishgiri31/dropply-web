import { NextRequest, NextResponse } from "next/server";

export const IDEMPOTENCY_HEADER = "Idempotency-Key";
const KEY_PATTERN = /^[A-Za-z0-9_-]{8,128}$/;

export type IdempotencyKeyResult =
  | { key: string | null; error?: undefined }
  | { key?: undefined; error: NextResponse };

export function readIdempotencyKey(req: NextRequest): IdempotencyKeyResult {
  const raw = req.headers.get(IDEMPOTENCY_HEADER)?.trim();
  if (!raw) return { key: null };
  if (!KEY_PATTERN.test(raw)) {
    return {
      error: NextResponse.json(
        { error: `Invalid ${IDEMPOTENCY_HEADER} header`, code: "IDEMPOTENCY_KEY_INVALID" },
        { status: 400 }
      ),
    };
  }
  return { key: raw };
}

export function isIdempotencyKeyConflict(err: unknown): boolean {
  if (typeof err !== "object" || err === null) return false;
  const e = err as { code?: unknown; meta?: { target?: unknown } };
  if (e.code !== "P2002") return false;
  const target = e.meta?.target;
  const fields = Array.isArray(target) ? target.map(String) : typeof target === "string" ? [target] : [];
  return fields.some((f) => f.includes("idempotencyKey"));
}

export function replayedOrderResponse(order: unknown): NextResponse {
  return NextResponse.json({ order }, { status: 200, headers: { "Idempotent-Replayed": "true" } });
}
