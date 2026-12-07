const router = require("express").Router();
const { authenticate } = require("../middleware/authenticate");
const { authorize } = require("../middleware/authorize");
const { ROLES } = require("../constants/roles");
const todo = require("../utils/notImplemented");

// OWNER: Junaid  (Auth, Notifications, Jobs, Files, Certificate PDF)
// Replace todo(...) with the real controller. Keep the middleware order: authenticate -> authorize -> validate -> controller.

// Own notifications only, newest first, paginated.
router.get("/notifications", authenticate, todo("Junaid", "GET /notifications"));

// Owner only.
router.patch("/notifications/:id/read", authenticate, todo("Junaid", "PATCH /notifications/:id/read"));

// Own only.
router.patch("/notifications/read-all", authenticate, todo("Junaid", "PATCH /notifications/read-all"));

module.exports = router;
