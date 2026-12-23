export interface RateLimitResult {
  ok: boolean;
  remaining: number;
  retryAfterSeconds: number;
}

export interface RateLimiter {
  check(key: string): RateLimitResult;
  size(): number;
}

/**
 * Sliding-window limiter kept in memory. Good for a single instance or a demo;
 * on a multi-instance deployment put the same interface in front of Redis.
 * The key map is capped so a flood of spoofed IPs cannot exhaust memory.
 */
export function createRateLimiter({
  limit,
  windowMs,
  maxKeys = 10_000,
  now = Date.now,
}: {
  limit: number;
  windowMs: number;
  maxKeys?: number;
  now?: () => number;
}): RateLimiter {
  const hits = new Map<string, number[]>();

  return {
    check(key) {
      const t = now();
      const recent = (hits.get(key) ?? []).filter((ts) => t - ts < windowMs);

      if (recent.length >= limit) {
        hits.set(key, recent);
        const oldest = recent[0] ?? t;
        return { ok: false, remaining: 0, retryAfterSeconds: Math.ceil((oldest + windowMs - t) / 1000) };
      }

      recent.push(t);
      hits.delete(key); // re-insert so Map order tracks recency
      hits.set(key, recent);
      while (hits.size > maxKeys) {
        const oldestKey = hits.keys().next().value;
        if (oldestKey === undefined) break;
        hits.delete(oldestKey);
      }
      return { ok: true, remaining: limit - recent.length, retryAfterSeconds: 0 };
    },
    size: () => hits.size,
  };
}
