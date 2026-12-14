const rateLimit = require("express-rate-limit");

// Use on login, forgot-password, resend-verification.
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 20,
  standardHeaders: true,
  legacyHeaders: false,
  skip: () => process.env.NODE_ENV === "test", // jest sets NODE_ENV=test; many logins in one test run must not hit 429
  message: { success: false, data: null, message: "Too many attempts. Try again later.", code: "TOO_MANY_REQUESTS" },
});

module.exports = { authLimiter };
