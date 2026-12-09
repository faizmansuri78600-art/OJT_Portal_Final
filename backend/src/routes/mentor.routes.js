const router = require("express").Router();
const { authenticate } = require("../middleware/authenticate");
const { authorize } = require("../middleware/authorize");
const { ROLES } = require("../constants/roles");
const todo = require("../utils/notImplemented");
const mentor = require("../controllers/mentor.controller");
const { noInput, ojtIdParam } = require("../validators/mentor.validator");
const report = require("../controllers/mentor-report.controller");
const { reviewInput: reportReviewInput } = require("../validators/mentor-report.validator");
const evaluation = require("../controllers/mentor-evaluation.controller");
const { ojtIdOnly, saveInput, submitInput } = require("../validators/mentor-evaluation.validator");
const announcement = require("../controllers/announcement.controller");
const { noInput, createInput, updateInput, deleteInput } = require("../validators/announcement.validator");
const content = require("../controllers/website-content.controller");
const v = require("../validators/website-content.validator");



// OWNER: Ayesha  (Faculty Mentor and Announcements)
// Replace todo(...) with the real controller. Keep the middleware order: authenticate -> authorize -> validate -> controller.

// Assigned count, pending diaries, pending reports.
router.get("/mentor/dashboard", authenticate, authorize(ROLES.MENTOR), todo("Ayesha", "GET /mentor/dashboard"));

// Only currently assigned students (Assigned/Ongoing).
router.get("/mentor/students", authenticate, authorize(ROLES.MENTOR), todo("Ayesha", "GET /mentor/students"));

// Student detail: company, supervisor, hours, diary status.
router.get("/mentor/students/:ojtId", authenticate, authorize(ROLES.MENTOR), todo("Ayesha", "GET /mentor/students/:ojtId"));

// Submitted diaries of assigned students; late flag.
router.get("/mentor/diary", authenticate, authorize(ROLES.MENTOR), todo("Ayesha", "GET /mentor/diary"));

// Approve | Changes Requested (remark mandatory).
router.patch("/mentor/diary/:id/review", authenticate, authorize(ROLES.MENTOR), todo("Ayesha", "PATCH /mentor/diary/:id/review"));

// Final reports of assigned students.
router.get("/mentor/reports", authenticate, authorize(ROLES.MENTOR), todo("Ayesha", "GET /mentor/reports"));

// Approve | Changes Requested (remark mandatory).
router.patch("/mentor/reports/:id/review", authenticate, authorize(ROLES.MENTOR), todo("Ayesha", "PATCH /mentor/reports/:id/review"));

// Own college evaluation.
router.get("/mentor/evaluations/:ojtId", authenticate, authorize(ROLES.MENTOR), todo("Ayesha", "GET /mentor/evaluations/:ojtId"));

// Weekly 0-15, Final 0-20, Viva 0-15. Viva only after final report Approved.
router.put("/mentor/evaluations/:ojtId", authenticate, authorize(ROLES.MENTOR), todo("Ayesha", "PUT /mentor/evaluations/:ojtId"));

// collegeStatus=Submitted; if companyStatus also Submitted -> Ready; notify coordinator.
router.post("/mentor/evaluations/:ojtId/submit", authenticate, authorize(ROLES.MENTOR), todo("Ayesha", "POST /mentor/evaluations/:ojtId/submit"));

module.exports = router;
