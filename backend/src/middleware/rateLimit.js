export function createRateLimit({
  windowMs = 15 * 60 * 1000,
  max = 100,
  message = "Too many requests. Please try again later.",
} = {}) {
  const buckets = new Map();
  let lastSweep = Date.now();

  return function rateLimit(request, response, next) {
    const now = Date.now();
    if (now - lastSweep > windowMs) {
      for (const [key, bucket] of buckets) {
        if (bucket.resetAt <= now) buckets.delete(key);
      }
      lastSweep = now;
    }

    const key = `${request.ip || request.socket?.remoteAddress || "unknown"}:${request.method}:${request.baseUrl}${request.path}`;
    let bucket = buckets.get(key);
    if (!bucket || bucket.resetAt <= now) {
      bucket = { count: 0, resetAt: now + windowMs };
      buckets.set(key, bucket);
    }
    bucket.count += 1;

    if (bucket.count > max) {
      const retryAfter = Math.max(1, Math.ceil((bucket.resetAt - now) / 1000));
      response.set("Retry-After", String(retryAfter));
      return response.status(429).json({ error: message });
    }

    return next();
  };
}
