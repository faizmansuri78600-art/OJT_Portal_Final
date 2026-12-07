const router = require("express").Router();
const { authenticate } = require("../middleware/authenticate");
const { authorize } = require("../middleware/authorize");
const { ROLES } = require("../constants/roles");
const todo = require("../utils/notImplemented");

// OWNER: Safwan  (Student A (profile, browse, apply, offer))
// Replace todo(...) with the real controller. Keep the middleware order: authenticate -> authorize -> validate -> controller.

// Own profile.
router.get("/students/me", authenticate, authorize(ROLES.STUDENT), todo("Safwan", "GET /students/me"));

// Update own profile (not isVerified / verificationStatus).
router.put("/students/me", authenticate, authorize(ROLES.STUDENT), todo("Safwan", "PUT /students/me"));

// PDF/DOCX max 5 MB, stored privately.
router.post("/students/me/resume", authenticate, authorize(ROLES.STUDENT), todo("Safwan", "POST /students/me/resume"));

// Student sees only Open + approved company + before lastDate + seats left. Filters + pagination.
router.get("/opportunities", authenticate, authorize(ROLES.STUDENT, ROLES.COMPANY, ROLES.COORDINATOR, ROLES.ADMIN), todo("Safwan", "GET /opportunities"));

// Details. Company sees only own.
router.get("/opportunities/:id", authenticate, authorize(ROLES.STUDENT, ROLES.COMPANY, ROLES.COORDINATOR, ROLES.ADMIN), todo("Safwan", "GET /opportunities/:id"));

// Rules R3,R4,R5: verified, resume, no duplicate, no active placement, opportunity open, seats left.
router.post("/applications", authenticate, authorize(ROLES.STUDENT), todo("Safwan", "POST /applications"));

// Own applications with status.
router.get("/applications/mine", authenticate, authorize(ROLES.STUDENT), todo("Safwan", "GET /applications/mine"));

// Only before Selected.
router.patch("/applications/:id/withdraw", authenticate, authorize(ROLES.STUDENT), todo("Safwan", "PATCH /applications/:id/withdraw"));

// accept|decline. Accept = TRANSACTION: Offer Accepted, other open applications Withdrawn, seatsFilled+1, notify.
router.patch("/applications/:id/respond", authenticate, authorize(ROLES.STUDENT), todo("Safwan", "PATCH /applications/:id/respond"));

// Own placement (company, supervisor, mentor, dates, hours progress).
router.get("/ojt/mine", authenticate, authorize(ROLES.STUDENT), todo("Safwan", "GET /ojt/mine"));

module.exports = router;
