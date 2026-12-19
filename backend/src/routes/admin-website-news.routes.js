
const router = require("express").Router();

const { authenticate } = require("../middleware/authenticate");
const { authorize } = require("../middleware/authorize");
const { validate } = require("../middleware/validate");
const { ROLES } = require("../constants/roles");

const controller = require("../controllers/website-content.controller");
const validator = require("../validators/website-content.validator");

// Only Administrator can manage website news and events.
const adminOnly = [authenticate, authorize(ROLES.ADMIN)];

// List all news and events.
router.get(
  "/admin/website/news",
  ...adminOnly,
  validator.newsList,
  controller.newsList
);

// Create a new news or event.
router.post(
  "/admin/website/news",
  ...adminOnly,
  validator.newsCreate,
  controller.newsCreate
);

// Update an existing news or event.
router.put(
  "/admin/website/news/:id",
  ...adminOnly,
  validator.newsUpdate,
  controller.newsUpdate
);

// Publish or archive a news or event.
router.patch(
  "/admin/website/news/:id/status",
  ...adminOnly,
  validator.newsStatus,
  controller.newsStatus
);

// Delete a Draft news or event.
router.delete(
  "/admin/website/news/:id",
  ...adminOnly,
  validator.newsDelete,
  controller.newsDelete
);

module.exports = router;
