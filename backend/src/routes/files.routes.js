const router = require("express").Router();
const { authenticate } = require("../middleware/authenticate");
const { authorize } = require("../middleware/authorize");
const { ROLES } = require("../constants/roles");
const todo = require("../utils/notImplemented");

// OWNER: Junaid  (Auth, Notifications, Jobs, Files, Certificate PDF)
// Replace todo(...) with the real controller. Keep the middleware order: authenticate -> authorize -> validate -> controller.

// Private file serving with ownership check (resumes, proofs, reports, certificates).
router.get("/files/:folder/:name", authenticate, todo("Junaid", "GET /files/:folder/:name"));

module.exports = router;
