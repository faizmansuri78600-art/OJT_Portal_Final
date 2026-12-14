const router = require("express").Router();
const multer = require("multer");
const { authenticate } = require("../middleware/authenticate");
const { authorize } = require("../middleware/authorize");
const { upload } = require("../middleware/upload");
const { ROLES } = require("../constants/roles");
const ApiError = require("../utils/ApiError");
const profile = require("../controllers/companyProfile.controller");
const opportunity = require("../controllers/opportunity.controller");
const companyApplication = require("../controllers/companyApplication.controller");
const companyOjt = require("../controllers/companyOjt.controller");
const companyEvaluation = require("../controllers/companyEvaluation.controller");
const companyCertificate = require("../controllers/companyCertificate.controller");
const companyDashboard = require("../controllers/companyDashboard.controller");

// OWNER: Hafsa  (Company)
// Middleware order: authenticate -> authorize -> (upload) -> controller (controllers validate with Joi).
// NOTE: GET/POST /company/attendance* are in student-activity.routes.js (Sameer).

const company = [authenticate, authorize(ROLES.COMPANY)];

// upload("logo") returns a multer instance, NOT a middleware. .single("logo") is needed,
// and multer errors must become clean 400 responses instead of 500.
const uploadLogo = (req, res, next) =>
  upload("logo").single("logo")(req, res, (err) => {
    if (!err) return next();
    if (err.code === "LIMIT_FILE_SIZE") return next(ApiError.badRequest("File is too large", "FILE_TOO_LARGE"));
    if (err instanceof multer.MulterError) return next(ApiError.badRequest(err.message, "UPLOAD_ERROR"));
    return next(err);
  });

// Counts: applicants, pending attendance, ongoing students.
router.get("/company/dashboard", ...company, companyDashboard.getDashboard);

// Own company + coordinator.
router.get("/companies/me", ...company, profile.getMe);

// Update profile + optional logo (multipart field "logo").
router.put("/companies/me", ...company, uploadLogo, profile.updateMe);

// Colleagues who can be chosen as supervisor.
router.get("/companies/me/coordinators", ...company, profile.getColleagues);

// Own opportunities with applicant counts.
router.get("/company/opportunities", ...company, opportunity.listMine);

// Only approved company (403 otherwise). Draft or Open.
router.post("/opportunities", ...company, opportunity.create);

// Own only. Seats cannot go below seatsFilled.
router.put("/opportunities/:id", ...company, opportunity.update);

// Draft -> Open.
router.patch("/opportunities/:id/publish", ...company, opportunity.publish);

// Stops new applications only.
router.patch("/opportunities/:id/close", ...company, opportunity.close);

// Own opportunities only; filters.
router.get("/company/applications", ...company, companyApplication.list);

// Applicant detail + resume link.
router.get("/company/applications/:id", ...company, companyApplication.detail);

// Under Review -> Selected | Rejected (reason).
router.patch("/company/applications/:id/status", ...company, companyApplication.changeStatus);

// Own placements.
router.get("/company/ojt", ...company, companyOjt.list);

// Assigned -> Ongoing.
router.patch("/company/ojt/:id/confirm-joining", ...company, companyOjt.confirmJoining);

// Reason required. Coordinator decides.
router.post("/company/ojt/:id/request-termination", ...company, companyOjt.requestTermination);

// Company evaluation: read / save draft / submit.
router.get("/company/evaluations/:ojtId", ...company, companyEvaluation.getOne);
router.put("/company/evaluations/:ojtId", ...company, companyEvaluation.saveDraft);
router.post("/company/evaluations/:ojtId/submit", ...company, companyEvaluation.submit);

// Only if resultStatus=Finalized and totalMarks >= passMark and OJT Completed.
router.post("/company/certificates/:ojtId/issue", ...company, companyCertificate.issue);

module.exports = router;
