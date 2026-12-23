const router = require("express").Router();
const { authenticate } = require("../middleware/authenticate");
const { authorize } = require("../middleware/authorize");
const { validate } = require("../middleware/validate");
const { ROLES } = require("../constants/roles");
const v = require("../validators/websitePartner.validator");
const c = require("../controllers/websitePartner.controller");

// OWNER: Safwan  (Website: Partner Companies, W18 to W22). Administrator only.
const admin = [authenticate, authorize(ROLES.ADMIN)];

// W18: all partners with the linked company's approval status.
router.get("/admin/website/partners", ...admin, validate(v.listQuerySchema, "query"), c.list);

// W19: create as Draft. name, logoMediaId, website (valid URL), displayOrder, optional companyId.
router.post("/admin/website/partners", ...admin, validate(v.createBodySchema), c.create);

// W20: edit, audit.
router.put("/admin/website/partners/:id", ...admin, validate(v.idParamSchema, "params"), validate(v.updateBodySchema), c.update);

// W21: publish | archive, atomic.
router.patch("/admin/website/partners/:id/status", ...admin, validate(v.idParamSchema, "params"), validate(v.statusBodySchema), c.changeStatus);

// W22: Draft only.
router.delete("/admin/website/partners/:id", ...admin, validate(v.idParamSchema, "params"), c.remove);

module.exports = router;
