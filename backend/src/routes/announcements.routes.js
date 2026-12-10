const router = require("express").Router();
const { authenticate } = require("../middleware/authenticate");
const { authorize } = require("../middleware/authorize");
const { ROLES } = require("../constants/roles");
const announcement = require("../controllers/announcement.controller");
const { noInput, createInput, updateInput, deleteInput } = require("../validators/announcement.validator");

// OWNER: Ayesha  (Faculty Mentor and Announcements)
// Middleware order: authenticate -> authorize -> validate -> controller.
const publishers = [authenticate, authorize(ROLES.COORDINATOR, ROLES.ADMIN)];

// Filtered by audience and expiry.
router.get("/announcements", authenticate, noInput, announcement.list);

// audience All|Students|Companies|Mentors, expiresOn optional.
router.post("/announcements", ...publishers, createInput, announcement.create);

// Edit.
router.put("/announcements/:id", ...publishers, updateInput, announcement.update);

// Delete.
router.delete("/announcements/:id", ...publishers, deleteInput, announcement.remove);

module.exports = router;
