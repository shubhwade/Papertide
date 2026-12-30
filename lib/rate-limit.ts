import { HttpError } from "./http";

// Counts live in memory, so each server instance has its own. That slows down
// password guessing and AI overuse; it is not protection against a large attack.
const windows = new Map<string, { count: number; resetAt: number }>();
const MAX_KEYS = 10_000;

export const RATE_LIMITS = {
  auth: { max: 10, windowMs: 60_000 },
  chat: { max: 15, windowMs: 60_000 },
};

export function clientIp(request: Request): string {
  return request.headers.get("x-forwarded-for")?.split(",")[0].trim() || "unknown";
}

/** Answers 429 when `key` has used up its requests for the current window. */
export function enforceRateLimit(key: string, { max, windowMs }: { max: number; windowMs: number }) {
  const now = Date.now();
  if (windows.size > MAX_KEYS) {
    for (const [k, entry] of windows) if (entry.resetAt <= now) windows.delete(k);
  }
  const entry = windows.get(key);
  if (!entry || entry.resetAt <= now) {
    windows.set(key, { count: 1, resetAt: now + windowMs });
    return;
  }
  if (entry.count >= max) throw new HttpError(429, "Too many requests. Please wait a minute and try again.");
  entry.count++;
}
