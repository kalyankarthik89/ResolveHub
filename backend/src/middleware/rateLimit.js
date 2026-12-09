export function createLoginRateLimiter({
  windowMs = 15 * 60 * 1000,
  maxAttempts = 10,
} = {}) {
  const attemptsByKey = new Map();

  return function loginRateLimiter(req, res, next) {
    const now = Date.now();
    const ip = req.ip || req.socket?.remoteAddress || 'unknown';
    const email = typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase() : '';
    const key = `${ip}|${email}`;

    const entry = attemptsByKey.get(key);
    if (!entry || entry.resetAt <= now) {
      attemptsByKey.set(key, { count: 1, resetAt: now + windowMs });
      return next();
    }

    if (entry.count >= maxAttempts) {
      const retryAfterSeconds = Math.max(1, Math.ceil((entry.resetAt - now) / 1000));
      res.setHeader('Retry-After', String(retryAfterSeconds));
      return res.status(429).json({
        error: {
          code: 'RATE_LIMITED',
          message: 'Too many login attempts. Please wait before trying again.',
        },
      });
    }

    entry.count += 1;
    return next();
  };
}
