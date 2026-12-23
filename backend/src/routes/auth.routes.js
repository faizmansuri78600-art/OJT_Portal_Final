const router = require("express").Router();
const { authenticate } = require("../middleware/authenticate");
const { validate } = require("../middleware/validate");
const { authLimiter } = require("../middleware/rateLimit");
const v = require("../validators/auth.validator");
const c = require("../controllers/auth.controller");

// OWNER: Junaid  (Auth)
// Middleware order: (rate limit) -> authenticate -> validate -> controller.

// Student or CompanyCoordinator only. users + profile in ONE transaction. Send verification mail.
// Company can send the proof as multipart field "proof".
router.post("/auth/register", authLimiter, c.receiveProof, validate(v.register), c.register, c.dropProofOnError);

// Rate limited. Generic error message. Returns token + {id,name,email,role,mustChangePassword}.
router.post("/auth/login", authLimiter, validate(v.login), c.login);

// Activates account (PendingEmail -> Active). Token valid 24h.
router.get("/auth/verify-email/:token", validate(v.verifyEmailParams, "params"), c.verifyEmail);

// Generic response.
router.post("/auth/resend-verification", authLimiter, validate(v.emailOnly), c.resendVerification);

// Same message whether email exists or not. Link valid 30 min.
router.post("/auth/forgot-password", authLimiter, validate(v.emailOnly), c.forgotPassword);

// One-time token.
router.post("/auth/reset-password", authLimiter, validate(v.resetPassword), c.resetPassword);

// Current user + profile.
router.get("/auth/me", authenticate, c.me);

// Clears mustChangePassword.
router.post("/auth/change-password", authenticate, validate(v.changePassword), c.changePassword);

// Client clears the token.
router.post("/auth/logout", authenticate, c.logout);

module.exports = router;
