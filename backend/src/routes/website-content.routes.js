const router = require("express").Router();
const { authenticate } = require("../middleware/authenticate");
const { authorize } = require("../middleware/authorize");
const { ROLES } = require("../constants/roles");
const v = require("../validators/website-content.validator");
const c = require("../controllers/website-content.controller");

// OWNER: Faizan  (website: news N1-N5 and FAQs W8-W12)
// Middleware order: authenticate -> authorize -> validate -> controller.
// The frontend (websiteService.js) calls /website/news* (Administrator + College Coordinator)
// and /admin/website/faqs* (Administrator only).
const newsRoles = [authenticate, authorize(ROLES.ADMIN, ROLES.COORDINATOR)];
const adminOnly = [authenticate, authorize(ROLES.ADMIN)];

// ---- News & events (N1 to N5)
router.get("/website/news", ...newsRoles, v.newsList, c.newsList);
router.post("/website/news", ...newsRoles, v.newsCreate, c.newsCreate);
router.put("/website/news/:id", ...newsRoles, v.newsUpdate, c.newsUpdate);
router.patch("/website/news/:id/status", ...newsRoles, v.newsStatus, c.newsStatus);
router.delete("/website/news/:id", ...newsRoles, v.newsDelete, c.newsDelete);

// ---- FAQs (W8 to W12)
router.get("/admin/website/faqs", ...adminOnly, v.faqList, c.faqList);
router.post("/admin/website/faqs", ...adminOnly, v.faqCreate, c.faqCreate);
router.put("/admin/website/faqs/:id", ...adminOnly, v.faqUpdate, c.faqUpdate);
router.patch("/admin/website/faqs/:id/status", ...adminOnly, v.faqStatus, c.faqStatus);
router.delete("/admin/website/faqs/:id", ...adminOnly, v.faqDelete, c.faqDelete);

module.exports = router;
