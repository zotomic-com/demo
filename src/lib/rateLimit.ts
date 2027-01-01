interface RateBucket {
  timestamps: number[];
}

const buckets = new Map<string, RateBucket>();

export interface RateLimitResult {
  allowed: boolean;
  waitSeconds: number;
}

/**
 * Sliding-window client-side rate limiter to protect UX flows alongside
 * the authoritative PostgreSQL enforce_rate_limit() check in supabase/schema.sql.
 */
export function checkRateLimit(
  action: string,
  maxAttempts: number,
  windowMs: number
): RateLimitResult {
  const now = Date.now();
  const existing = buckets.get(action) ?? { timestamps: [] };
  const valid = existing.timestamps.filter((ts) => now - ts < windowMs);

  if (valid.length >= maxAttempts) {
    const oldest = valid[0];
    const waitSeconds = Math.max(1, Math.ceil((windowMs - (now - oldest)) / 1000));
    buckets.set(action, { timestamps: valid });
    return { allowed: false, waitSeconds };
  }

  valid.push(now);
  buckets.set(action, { timestamps: valid });
  return { allowed: true, waitSeconds: 0 };
}
