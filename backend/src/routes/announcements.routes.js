const router = require("express").Router();
const { authenticate } = require("../middleware/authenticate");
const { authorize } = require("../middleware/authorize");
const { ROLES } = require("../constants/roles");
const todo = require("../utils/notImplemented");

// OWNER: Ayesha  (Faculty Mentor and Announcements)
// Replace todo(...) with the real controller. Keep the middleware order: authenticate -> authorize -> validate -> controller.

// Filtered by audience and expiry.
router.get("/announcements", authenticate, todo("Ayesha", "GET /announcements"));

// audience All|Students|Companies|Mentors, expiresOn optional.
router.post("/announcements", authenticate, authorize(ROLES.COORDINATOR, ROLES.ADMIN), todo("Ayesha", "POST /announcements"));

// Edit.
router.put("/announcements/:id", authenticate, authorize(ROLES.COORDINATOR, ROLES.ADMIN), todo("Ayesha", "PUT /announcements/:id"));

// Delete.
router.delete("/announcements/:id", authenticate, authorize(ROLES.COORDINATOR, ROLES.ADMIN), todo("Ayesha", "DELETE /announcements/:id"));

module.exports = router;
