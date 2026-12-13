// Rate limits for the public website routes (R24).
const rateLimit = require("express-rate-limit");

const tooMany = { success: false, data: null, message: "Too many requests. Please try again later.", code: "TOO_MANY_REQUESTS" };

// Public GET routes: 120 requests per minute per IP.
const publicReadLimiter = rateLimit({ windowMs: 60 * 1000, max: 120, standardHeaders: true, legacyHeaders: false, message: tooMany });

// Contact form: 5 submissions per hour per IP (the sixth gets 429).
const contactLimiter = rateLimit({ windowMs: 60 * 60 * 1000, max: 5, standardHeaders: true, legacyHeaders: false, message: tooMany });

// Cache-Control for public GET routes (60 seconds, S52).
const publicCache = (req, res, next) => {
  res.set("Cache-Control", "public, max-age=60");
  next();
};

module.exports = { publicReadLimiter, contactLimiter, publicCache };
