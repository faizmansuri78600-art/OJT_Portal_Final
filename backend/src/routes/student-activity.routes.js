const router = require("express").Router();
const { authenticate } = require("../middleware/authenticate");
const { authorize } = require("../middleware/authorize");
const { ROLES } = require("../constants/roles");
const todo = require("../utils/notImplemented");

// OWNER: Sameer  (Student B (attendance, diary, reports) and company attendance approval)
// Replace todo(...) with the real controller. Keep the middleware order: authenticate -> authorize -> validate -> controller.

// Stats: hours progress, pending diary, notifications count.
router.get("/students/me/dashboard", authenticate, authorize(ROLES.STUDENT), todo("Sameer", "GET /students/me/dashboard"));

// R10: OJT Ongoing, today (IST) only, one per date, approved+pending <= requiredHours.
router.post("/attendance", authenticate, authorize(ROLES.STUDENT), todo("Sameer", "POST /attendance"));

// Edit own entry while Pending, or correct a Rejected one.
router.put("/attendance/:id", authenticate, authorize(ROLES.STUDENT), todo("Sameer", "PUT /attendance/:id"));

// History + summary (approved hours).
router.get("/attendance/mine", authenticate, authorize(ROLES.STUDENT), todo("Sameer", "GET /attendance/mine"));

// Own weekly reports.
router.get("/diary/mine", authenticate, authorize(ROLES.STUDENT), todo("Sameer", "GET /diary/mine"));

// Create draft for a week (weekNumber from startDate).
router.post("/diary", authenticate, authorize(ROLES.STUDENT), todo("Sameer", "POST /diary"));

// Editable only in Draft or Changes Requested.
router.put("/diary/:id", authenticate, authorize(ROLES.STUDENT), todo("Sameer", "PUT /diary/:id"));

// Submitted; isLate if after Sunday 23:59 IST; notify mentor.
router.post("/diary/:id/submit", authenticate, authorize(ROLES.STUDENT), todo("Sameer", "POST /diary/:id/submit"));

// R11: only when approved hours >= requiredHours. PDF/DOCX max 10 MB.
router.post("/reports/final", authenticate, authorize(ROLES.STUDENT), todo("Sameer", "POST /reports/final"));

// Final report + status + remarks.
router.get("/reports/mine", authenticate, authorize(ROLES.STUDENT), todo("Sameer", "GET /reports/mine"));

// Own certificates.
router.get("/certificates/mine", authenticate, authorize(ROLES.STUDENT), todo("Sameer", "GET /certificates/mine"));

// Ownership check (student of placement, issuing company coordinator, assigned mentor, coordinator, admin).
router.get("/certificates/:id/download", authenticate, authorize(ROLES.STUDENT, ROLES.COMPANY, ROLES.MENTOR, ROLES.COORDINATOR, ROLES.ADMIN), todo("Sameer", "GET /certificates/:id/download"));

// Pending entries for own company placements, grouped by student/date.
router.get("/company/attendance", authenticate, authorize(ROLES.COMPANY), todo("Sameer", "GET /company/attendance"));

// approve|reject (reason required). Own company only.
router.patch("/company/attendance/:id", authenticate, authorize(ROLES.COMPANY), todo("Sameer", "PATCH /company/attendance/:id"));

// Add missed entry for a student (addedByCompany=true, remark).
router.post("/company/attendance", authenticate, authorize(ROLES.COMPANY), todo("Sameer", "POST /company/attendance"));

module.exports = router;
