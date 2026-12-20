const buckets = new Map<string, { count: number; resetAt: number }>()

export type RateLimitResult = { ok: boolean; retryAfter: number }

/**
 * Best-effort in-memory limiter per function instance. It is not a global
 * quota, but it stops hammering and credential stuffing from one client.
 */
export function rateLimit(
  key: string,
  limit = 10,
  windowMs = 60_000,
): RateLimitResult {
  const now = Date.now()
  const bucket = buckets.get(key)
  if (!bucket || bucket.resetAt <= now) {
    buckets.set(key, { count: 1, resetAt: now + windowMs })
    return { ok: true, retryAfter: 0 }
  }
  if (bucket.count >= limit) {
    return { ok: false, retryAfter: Math.ceil((bucket.resetAt - now) / 1000) }
  }
  bucket.count += 1
  return { ok: true, retryAfter: 0 }
}
