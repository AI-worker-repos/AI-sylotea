/**
 * Simple in-memory IP rate limiter (per process lifetime).
 * Suitable for single-node cPanel deploys.
 */
export function createRateLimiter(opts: {
  windowMs: number;
  maxRequests: number;
}) {
  const rateMap = new Map<string, { count: number; resetAt: number }>();

  return function isRateLimited(ip: string): boolean {
    const now = Date.now();
    const entry = rateMap.get(ip);
    if (!entry || now > entry.resetAt) {
      rateMap.set(ip, { count: 1, resetAt: now + opts.windowMs });
      return false;
    }
    entry.count++;
    return entry.count > opts.maxRequests;
  };
}
