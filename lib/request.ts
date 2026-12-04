import "server-only";
import { createHash } from "node:crypto";

// A salted hash of the caller's IP, so limits work without storing addresses.
export function ipHash(req: Request) {
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || req.headers.get("x-real-ip") || "unknown";
  const salt = process.env.IP_HASH_SALT || "klin";
  return createHash("sha256").update(`${salt}:${ip}`).digest("hex").slice(0, 32);
}

export const sha256 = (s: string) => createHash("sha256").update(s).digest("hex");

// Best-effort per-instance limiter for cheap abuse protection.
const hits = new Map<string, number[]>();
export function rateLimited(key: string, max: number, windowMs: number) {
  const now = Date.now();
  const list = (hits.get(key) || []).filter((t) => now - t < windowMs);
  list.push(now);
  hits.set(key, list);
  if (hits.size > 5000) hits.clear();
  return list.length > max;
}
