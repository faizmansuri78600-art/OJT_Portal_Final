const router = require("express").Router();
const { validate } = require("../middleware/validate");
const { publicReadLimiter, contactLimiter, publicCache } = require("../middleware/publicRateLimit");
const c = require("../controllers/public.controller");
const v = require("../validators/public.validator");

// OWNER: Junaid  (public website, NO token). Rules: R21, R24, WM3, WM4.
// Every GET: rate limit 120/min per IP, Cache-Control 60 s, Joi on query and params, Published content only.
const read = [publicReadLimiter, publicCache];

router.get("/public/site", ...read, validate(v.noQuery, "query"), c.site);                                          // P1
router.get("/public/pages/:pageKey", ...read, validate(v.pageKeyParam, "params"), validate(v.noQuery, "query"), c.page); // P2
router.get("/public/news", ...read, validate(v.newsQuery, "query"), c.newsList);                                    // P3
router.get("/public/news/:id", ...read, validate(v.newsIdParam, "params"), validate(v.noQuery, "query"), c.newsOne); // P4
router.get("/public/faqs", ...read, validate(v.faqQuery, "query"), c.faqs);                                         // P5
router.get("/public/success-stories", ...read, validate(v.noQuery, "query"), c.stories);                            // P6
router.get("/public/partners", ...read, validate(v.noQuery, "query"), c.partners);                                  // P7
router.post("/public/contact", contactLimiter, validate(v.contactBody), c.contact);                                 // P8

module.exports = router;
