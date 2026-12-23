const router = require("express").Router();
const { authenticate } = require("../middleware/authenticate");
const { validate } = require("../middleware/validate");
const v = require("../validators/notifications.validator");
const c = require("../controllers/notifications.controller");

// OWNER: Junaid  (Notifications). Every role may call these, but only for its own notifications.

// Own notifications only, newest first, paginated. ?unread=true for unread only.
router.get("/notifications", authenticate, validate(v.list, "query"), c.list);

// Own only. Declared before "/:id/read" for clarity.
router.patch("/notifications/read-all", authenticate, c.markAllRead);

// Owner only.
router.patch("/notifications/:id/read", authenticate, validate(v.idParams, "params"), c.markRead);

module.exports = router;
