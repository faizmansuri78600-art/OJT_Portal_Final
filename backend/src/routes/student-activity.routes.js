const router = require("express").Router();
const multer = require("multer");
const { authenticate } = require("../middleware/authenticate");
const { authorize } = require("../middleware/authorize");
const { validate } = require("../middleware/validate");
const { upload } = require("../middleware/upload");
const { ROLES } = require("../constants/roles");
const ApiError = require("../utils/ApiError");
const { safeUnlink } = require("../services/activityCommon.service");
const v = require("../validators/studentActivity.validator");
const c = require("../controllers/studentActivity.controller");

// OWNER: Sameer  (Student B: attendance, diary, reports, certificates + company attendance approval)
// Middleware order everywhere: authenticate -> authorize -> (upload) -> validate -> controller.

// multer errors become clean 400 responses; uploaded files are removed when a later step fails
const uploadFile = (kind) => {
  const single = upload(kind).single("file");
  return (req, res, next) =>
    single(req, res, (err) => {
      if (!err) return next();
      if (err.code === "LIMIT_FILE_SIZE") return next(ApiError.badRequest("File is too large", "FILE_TOO_LARGE"));
      if (err instanceof multer.MulterError) return next(ApiError.badRequest(err.message, "UPLOAD_ERROR"));
      return next(err);
    });
};
// eslint-disable-next-line no-unused-vars
const cleanupUpload = (err, req, res, next) => {
  if (req.file) safeUnlink(req.file.path);
  next(err);
};

const student = [authenticate, authorize(ROLES.STUDENT)];
const company = [authenticate, authorize(ROLES.COMPANY)];

// ---- dashboard
router.get("/students/me/dashboard", ...student, c.dashboard);

// ---- attendance (R10, S24 to S28)
router.post("/attendance", ...student, validate(v.createAttendance), c.createAttendance);
router.get("/attendance/mine", ...student, validate(v.attendanceMineQuery, "query"), c.myAttendance);
router.put("/attendance/:id", ...student, validate(v.attendanceId, "params"), validate(v.updateAttendance), c.updateAttendance);

// ---- weekly diary (R19, S29, S30)
router.get("/diary/mine", ...student, c.myDiary);
router.post("/diary", ...student, uploadFile("diary"), validate(v.createDiary), c.createDiary, cleanupUpload);
router.put("/diary/:id", ...student, uploadFile("diary"), validate(v.diaryId, "params"), validate(v.updateDiary), c.updateDiary, cleanupUpload);
router.post("/diary/:id/submit", ...student, validate(v.diaryId, "params"), c.submitDiary);

// ---- final report (R11, S31)
router.post("/reports/final", ...student, uploadFile("report"), c.submitFinalReport, cleanupUpload);
router.get("/reports/mine", ...student, c.myReport);

// ---- certificates (S38)
router.get("/certificates/mine", ...student, c.myCertificates);
router.get(
  "/certificates/:id/download",
  authenticate,
  authorize(ROLES.STUDENT, ROLES.COMPANY, ROLES.MENTOR, ROLES.COORDINATOR, ROLES.ADMIN),
  validate(v.certificateId, "params"),
  c.downloadCertificate
);

// ---- company: attendance approval
router.get("/company/attendance", ...company, validate(v.companyAttendanceQuery, "query"), c.companyList);
router.post("/company/attendance", ...company, validate(v.addMissedAttendance), c.companyAddMissed);
router.patch("/company/attendance/:id", ...company, validate(v.attendanceId, "params"), validate(v.reviewAttendance), c.companyReview);

module.exports = router;
