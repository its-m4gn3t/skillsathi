const rateLimit = require('express-rate-limit');

const { ipKeyGenerator } = rateLimit;

const windowMs = 15 * 60 * 1000;

// Behind the Cloudflare tunnel, req.ip can be a shared proxy address.
// Use Cloudflare's client IP header when present so each visitor gets a bucket.
const keyGenerator = (req) => {
  const cf = req.headers['cf-connecting-ip'];
  const ip = (typeof cf === 'string' && cf.trim()) || req.ip;
  return ipKeyGenerator(ip);
};

// General API limiter. Kept generous because the SPA fetches several endpoints per page.
const limiter = rateLimit({
  windowMs,
  max: Number(process.env.RATE_LIMIT_MAX) || 1500,
  standardHeaders: true,
  legacyHeaders: false,
  keyGenerator,
  message: 'Too many requests from this IP, please try again after 15 minutes',
});

// Stricter limiter for credential endpoints.
const authLimiter = rateLimit({
  windowMs,
  max: Number(process.env.AUTH_RATE_LIMIT_MAX) || 30,
  standardHeaders: true,
  legacyHeaders: false,
  keyGenerator,
  message: 'Too many login attempts from this IP, please try again after 15 minutes',
});

module.exports = limiter;
module.exports.authLimiter = authLimiter;
