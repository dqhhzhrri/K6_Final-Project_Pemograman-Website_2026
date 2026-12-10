/**
 * Rate limiter ringan berbasis IP (in-memory) khusus endpoint autentikasi.
 * Mencegah brute-force lintas banyak email dan spam OTP/forgot-password,
 * tanpa mengganggu performa endpoint normal (target 100 req < 1 detik).
 */
export function createIpRateLimiter({
  windowMs = 15 * 60 * 1000,
  maxRequests = 20,
  message = 'Terlalu banyak permintaan dari IP ini. Silakan coba lagi nanti.',
} = {}) {
  const hits = new Map();

  // Pembersihan berkala agar memori tidak menumpuk
  const cleanupTimer = setInterval(() => {
    const now = Date.now();
    for (const [key, entry] of hits.entries()) {
      if (entry.resetAt <= now) {
        hits.delete(key);
      }
    }
  }, Math.min(windowMs, 5 * 60 * 1000));
  if (typeof cleanupTimer.unref === 'function') {
    cleanupTimer.unref();
  }

  return (req, res, next) => {
    const ip = req.ip || req.socket?.remoteAddress || 'unknown';
    const now = Date.now();
    const existing = hits.get(ip);

    if (!existing || existing.resetAt <= now) {
      hits.set(ip, { count: 1, resetAt: now + windowMs });
      return next();
    }

    existing.count += 1;
    if (existing.count > maxRequests) {
      const retryAfterSec = Math.ceil((existing.resetAt - now) / 1000);
      res.setHeader('Retry-After', String(retryAfterSec));
      return res.status(429).json({
        success: false,
        message,
      });
    }

    return next();
  };
}
