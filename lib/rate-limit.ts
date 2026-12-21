export interface RateLimitResult {
  limited: boolean
  retryAfterS: number
}

export interface RateLimiterOptions {
  maxRequests: number
  windowMs: number
  maxEntries?: number
}

// In-memory per-instance rate limiter (stops single-client bursts, not distributed traffic).
// Add a Vercel Firewall rule or shared store (e.g. KV) for a hard global limit.
export function createRateLimiter({
  maxRequests,
  windowMs,
  maxEntries = 5_000,
}: RateLimiterOptions) {
  const hits = new Map<string, number[]>()

  return function check(ip: string): RateLimitResult {
    const now = Date.now()
    const recent = (hits.get(ip) ?? []).filter((t) => now - t < windowMs)

    if (recent.length >= maxRequests) {
      hits.set(ip, recent)
      const retryAfterS = Math.ceil((windowMs - (now - recent[0])) / 1000)
      return { limited: true, retryAfterS: Math.max(1, retryAfterS) }
    }

    recent.push(now)
    hits.set(ip, recent)

    if (hits.size > maxEntries) {
      for (const [key, times] of hits) {
        if (times.every((t) => now - t >= windowMs)) hits.delete(key)
      }
    }

    return { limited: false, retryAfterS: 0 }
  }
}

export function clientIp(req: Request): string {
  const forwarded = req.headers.get("x-forwarded-for")
  return (
    forwarded?.split(",")[0]?.trim() ||
    req.headers.get("x-real-ip") ||
    "unknown"
  )
}
