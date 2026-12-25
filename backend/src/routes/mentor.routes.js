const router = require("express").Router();
const { authenticate } = require("../middleware/authenticate");
const { authorize } = require("../middleware/authorize");
const { ROLES } = require("../constants/roles");
const mentor = require("../controllers/mentor.controller");
const { noInput, ojtIdParam } = require("../validators/mentor.validator");
const diary = require("../controllers/mentor-diary.controller");
const { reviewInput: diaryReviewInput } = require("../validators/mentor-diary.validator");
const report = require("../controllers/mentor-report.controller");
const { reviewInput: reportReviewInput } = require("../validators/mentor-report.validator");
const evaluation = require("../controllers/mentor-evaluation.controller");
const { ojtIdOnly, saveInput, submitInput } = require("../validators/mentor-evaluation.validator");

// OWNER: Ayesha  (Faculty Mentor and Announcements)
// Middleware order: authenticate -> authorize -> validate -> controller.
const mentorOnly = [authenticate, authorize(ROLES.MENTOR)];

// Assigned count, pending diaries, pending reports, upcoming vivas.
router.get("/mentor/dashboard", ...mentorOnly, noInput, mentor.dashboard);

// Only currently assigned students (Assigned/Ongoing).
router.get("/mentor/students", ...mentorOnly, noInput, mentor.students);

// Student detail: company, supervisor, hours, diary status.
router.get("/mentor/students/:ojtId", ...mentorOnly, ojtIdParam, mentor.studentDetail);

// Full OJT report of one student as a PDF download.
router.get("/mentor/students/:ojtId/pdf", ...mentorOnly, ojtIdParam, mentor.studentPdf);

// Submitted diaries of assigned students; late flag.
router.get("/mentor/diary", ...mentorOnly, noInput, diary.list);

// Approve | Changes Requested (remark mandatory).
router.patch("/mentor/diary/:id/review", ...mentorOnly, diaryReviewInput, diary.review);

// Final reports of assigned students.
router.get("/mentor/reports", ...mentorOnly, noInput, report.list);

// Approve | Changes Requested (remark mandatory).
router.patch("/mentor/reports/:id/review", ...mentorOnly, reportReviewInput, report.review);

// Own college evaluation.
router.get("/mentor/evaluations/:ojtId", ...mentorOnly, ojtIdOnly, evaluation.get);

// Weekly 0-15, Final 0-20, Viva 0-15. Viva only after final report Approved.
router.put("/mentor/evaluations/:ojtId", ...mentorOnly, saveInput, evaluation.save);

// collegeStatus=Submitted; if companyStatus also Submitted -> Ready; notify coordinator.
router.post("/mentor/evaluations/:ojtId/submit", ...mentorOnly, submitInput, evaluation.submit);

module.exports = router;
