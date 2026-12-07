const router = require("express").Router();
const { authenticate } = require("../middleware/authenticate");
const { authorize } = require("../middleware/authorize");
const { ROLES } = require("../constants/roles");
const todo = require("../utils/notImplemented");

// OWNER: Junaid  (Auth, Notifications, Jobs, Files, Certificate PDF)
// Replace todo(...) with the real controller. Keep the middleware order: authenticate -> authorize -> validate -> controller.

// Student or CompanyCoordinator only. users + profile in ONE transaction. Send verification mail.
router.post("/auth/register", todo("Junaid", "POST /auth/register"));

// Rate limited. Generic error message. Returns token + {id,name,email,role}.
router.post("/auth/login", todo("Junaid", "POST /auth/login"));

// Activates account (PendingEmail -> Active). Token valid 24h.
router.get("/auth/verify-email/:token", todo("Junaid", "GET /auth/verify-email/:token"));

// Generic response.
router.post("/auth/resend-verification", todo("Junaid", "POST /auth/resend-verification"));

// Same message whether email exists or not. Link valid 30 min.
router.post("/auth/forgot-password", todo("Junaid", "POST /auth/forgot-password"));

// One-time token.
router.post("/auth/reset-password", todo("Junaid", "POST /auth/reset-password"));

// Current user + profile.
router.get("/auth/me", authenticate, todo("Junaid", "GET /auth/me"));

// Clears mustChangePassword.
router.post("/auth/change-password", authenticate, todo("Junaid", "POST /auth/change-password"));

// Client clears token.
router.post("/auth/logout", authenticate, todo("Junaid", "POST /auth/logout"));

module.exports = router;
