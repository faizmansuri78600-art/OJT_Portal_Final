const router = require("express").Router();
const { authenticate } = require("../middleware/authenticate");
const { authorize } = require("../middleware/authorize");
const { validate } = require("../middleware/validate");
const { ROLES } = require("../constants/roles");
const studentProfile = require("../controllers/studentProfile.controller");
const studentOpportunity = require("../controllers/studentOpportunity.controller");
const studentApplication = require("../controllers/studentApplication.controller");
const studentOffer = require("../controllers/studentOffer.controller");
const studentOjt = require("../controllers/studentOjt.controller");
const { updateStudentProfileSchema } = require("../validators/studentProfile.validator");
const { listOpportunitiesQuerySchema, opportunityIdParamSchema } = require("../validators/studentOpportunity.validator");
const { applySchema, myApplicationsQuerySchema } = require("../validators/studentApplication.validator");
const { applicationIdParamSchema, respondSchema } = require("../validators/studentOffer.validator");

// OWNER: Safwan  (Student A (profile, browse, apply, offer))
// Keep the middleware order: authenticate -> authorize -> validate -> controller.

// Own profile.
router.get("/students/me", authenticate, authorize(ROLES.STUDENT), studentProfile.getMe);

// Update own profile (not isVerified / verificationStatus).
router.put("/students/me", authenticate, authorize(ROLES.STUDENT), validate(updateStudentProfileSchema), studentProfile.updateMe);

// PDF/DOCX max 5 MB, stored privately.
router.post("/students/me/resume", authenticate, authorize(ROLES.STUDENT), studentProfile.receiveResume, studentProfile.uploadResume);

// Student sees only Open + approved company + before lastDate + seats left. Filters + pagination.
router.get("/opportunities", authenticate, authorize(ROLES.STUDENT, ROLES.COMPANY, ROLES.COORDINATOR, ROLES.ADMIN), validate(listOpportunitiesQuerySchema, "query"), studentOpportunity.list);

// Details. Company sees only own.
router.get("/opportunities/:id", authenticate, authorize(ROLES.STUDENT, ROLES.COMPANY, ROLES.COORDINATOR, ROLES.ADMIN), validate(opportunityIdParamSchema, "params"), studentOpportunity.details);

// Rules R3,R4,R5: verified, resume, no duplicate, no active placement, opportunity open, seats left.
router.post("/applications", authenticate, authorize(ROLES.STUDENT), validate(applySchema), studentApplication.apply);

// Own applications with status.
router.get("/applications/mine", authenticate, authorize(ROLES.STUDENT), validate(myApplicationsQuerySchema, "query"), studentApplication.listMine);

// Only before Selected.
router.patch("/applications/:id/withdraw", authenticate, authorize(ROLES.STUDENT), validate(applicationIdParamSchema, "params"), studentOffer.withdraw);

// accept|decline. Accept = TRANSACTION: Offer Accepted, other open applications Withdrawn, seatsFilled+1, notify.
router.patch("/applications/:id/respond", authenticate, authorize(ROLES.STUDENT), validate(applicationIdParamSchema, "params"), validate(respondSchema), studentOffer.respond);

// Own placement (company, supervisor, mentor, dates, hours progress).
router.get("/ojt/mine", authenticate, authorize(ROLES.STUDENT), studentOjt.mine);

module.exports = router;
