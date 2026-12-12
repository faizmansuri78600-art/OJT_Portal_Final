const router = require("express").Router();
const { authenticate } = require("../middleware/authenticate");
const { authorize } = require("../middleware/authorize");
const { validate } = require("../middleware/validate");
const { ROLES } = require("../constants/roles");
const v = require("../validators/websiteStory.validator");
const c = require("../controllers/websiteStory.controller");

// OWNER: Safwan  (Website: Success Stories, W13 to W17). Administrator only.
const admin = [authenticate, authorize(ROLES.ADMIN)];

// W13: all stories, filter by status, pagination.
router.get("/admin/website/stories", ...admin, validate(v.listQuerySchema, "query"), c.list);

// W14: create as Draft.
router.post("/admin/website/stories", ...admin, validate(v.createBodySchema), c.create);

// W15: edit, text sanitized, audit before / after.
router.put("/admin/website/stories/:id", ...admin, validate(v.idParamSchema, "params"), validate(v.updateBodySchema), c.update);

// W16: publish | archive. Publish needs consentConfirmed = true (S63). Atomic status check (R28).
router.patch("/admin/website/stories/:id/status", ...admin, validate(v.idParamSchema, "params"), validate(v.statusBodySchema), c.changeStatus);

// W17: Draft only, 409 otherwise (S64).
router.delete("/admin/website/stories/:id", ...admin, validate(v.idParamSchema, "params"), c.remove);

module.exports = router;
