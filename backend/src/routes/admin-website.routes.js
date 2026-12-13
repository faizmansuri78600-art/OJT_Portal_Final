const router = require("express").Router();
const Joi = require("joi");
const { authenticate } = require("../middleware/authenticate");
const { authorize } = require("../middleware/authorize");
const { validate } = require("../middleware/validate");
const { ROLES } = require("../constants/roles");
const page = require("../controllers/website-page.controller");
const message = require("../controllers/website-message.controller");
const { pageKeyParam, siteBody, draftBody, versionBody } = require("../validators/website-page.validator");
const { listQuery, idParam, updateBody } = require("../validators/website-message.validator");

// OWNER: Faizan  (website: dashboard, site settings, page content, contact messages)
// Middleware order: authenticate -> authorize -> validate -> controller. Only Administrator (website decision W1).
const adminOnly = [authenticate, authorize(ROLES.ADMIN)];
const noQuery = validate(Joi.object({}), "query");

// W1 Counts of Published and Draft per type, unread messages, last 10 website audit rows.
router.get("/admin/website/dashboard", ...adminOnly, noQuery, message.getDashboard);

// W2 Site settings document (id "site").
router.get("/admin/website/site", ...adminOnly, noQuery, page.getSite);

// W3 Update site settings. logoMediaId must exist in mediafiles. Audit log.
router.put("/admin/website/site", ...adminOnly, validate(siteBody), page.updateSite);

// W4 All three pages with published, draft, previous and version.
router.get("/admin/website/pages", ...adminOnly, noQuery, page.listPages);

// W5 Save Draft. Body has version; a stale version returns 409 (S67).
router.put("/admin/website/pages/:pageKey", ...adminOnly, validate(pageKeyParam, "params"), validate(draftBody), page.saveDraft);

// W6 Publish the Draft (needs the right version).
router.patch("/admin/website/pages/:pageKey/publish", ...adminOnly, validate(pageKeyParam, "params"), validate(versionBody), page.publish);

// W7 Roll back to the previous published version (one step).
router.post("/admin/website/pages/:pageKey/rollback", ...adminOnly, validate(pageKeyParam, "params"), validate(versionBody), page.rollback);

// W26 Messages list: filter by status, newest first, paginated.
router.get("/admin/website/messages", ...adminOnly, validate(listQuery, "query"), message.list);

// W27 One message. Opening a New message sets it to Read (S61).
router.get("/admin/website/messages/:id", ...adminOnly, validate(idParam, "params"), noQuery, message.open);

// W28 Set Replied or Closed and/or internalNote. Never back to New. Stores handledByUserId and handledOn. Audit log.
router.patch("/admin/website/messages/:id", ...adminOnly, validate(idParam, "params"), validate(updateBody), message.update);

module.exports = router;
