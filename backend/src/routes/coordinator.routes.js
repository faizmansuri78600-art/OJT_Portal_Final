const router = require("express").Router();
const { authenticate } = require("../middleware/authenticate");
const { authorize } = require("../middleware/authorize");
const { ROLES } = require("../constants/roles");
const todo = require("../utils/notImplemented");

// OWNER: Noziya  (College Coordinator)
// Replace todo(...) with the real controller. Keep the middleware order: authenticate -> authorize -> validate -> controller.

// Pending counts and quick stats.
router.get("/coordinator/dashboard", authenticate, authorize(ROLES.COORDINATOR), todo("Noziya", "GET /coordinator/dashboard"));

// Filter by verificationStatus.
router.get("/coordinator/students", authenticate, authorize(ROLES.COORDINATOR), todo("Noziya", "GET /coordinator/students"));

// Verify | Reject (reason). Keep isVerified in sync.
router.patch("/coordinator/students/:id/verify", authenticate, authorize(ROLES.COORDINATOR), todo("Noziya", "PATCH /coordinator/students/:id/verify"));

// Filter by approvalStatus; includes proof link.
router.get("/coordinator/companies", authenticate, authorize(ROLES.COORDINATOR), todo("Noziya", "GET /coordinator/companies"));

// Approve | Reject (reason) | Suspend. Idempotent: second call = 'already processed'.
router.patch("/coordinator/companies/:id/decision", authenticate, authorize(ROLES.COORDINATOR), todo("Noziya", "PATCH /coordinator/companies/:id/decision"));

// Applications in status Offer Accepted with no placement yet.
router.get("/coordinator/pending-assignments", authenticate, authorize(ROLES.COORDINATOR), todo("Noziya", "GET /coordinator/pending-assignments"));

// Mentors with current active load.
router.get("/coordinator/mentors", authenticate, authorize(ROLES.COORDINATOR), todo("Noziya", "GET /coordinator/mentors"));

// TRANSACTION: check mentorLimit, create assignedojts (Assigned) with studentId, companyId, requiredHours, notify.
router.post("/coordinator/mentor-assignments", authenticate, authorize(ROLES.COORDINATOR), todo("Noziya", "POST /coordinator/mentor-assignments"));

// Reassign with reason; push old mentor into mentorHistory.
router.patch("/coordinator/mentor-assignments/:ojtId", authenticate, authorize(ROLES.COORDINATOR), todo("Noziya", "PATCH /coordinator/mentor-assignments/:ojtId"));

// Tracking list with filters (department, company, mentor, status).
router.get("/coordinator/ojt", authenticate, authorize(ROLES.COORDINATOR), todo("Noziya", "GET /coordinator/ojt"));

// extend endDate | terminate (reason) | cancel (before start).
router.patch("/coordinator/ojt/:id", authenticate, authorize(ROLES.COORDINATOR), todo("Noziya", "PATCH /coordinator/ojt/:id"));

// Requests from companies.
router.get("/coordinator/termination-requests", authenticate, authorize(ROLES.COORDINATOR), todo("Noziya", "GET /coordinator/termination-requests"));

// Evaluations with resultStatus Ready / Finalized.
router.get("/coordinator/results", authenticate, authorize(ROLES.COORDINATOR), todo("Noziya", "GET /coordinator/results"));

// TRANSACTION: only if Ready; totalMarks = sum (server); resultStatus Finalized; OJT Completed; notify.
router.post("/coordinator/results/:ojtId/finalize", authenticate, authorize(ROLES.COORDINATOR), todo("Noziya", "POST /coordinator/results/:ojtId/finalize"));

// Consolidated reports + CSV/PDF export.
router.get("/coordinator/reports", authenticate, authorize(ROLES.COORDINATOR), todo("Noziya", "GET /coordinator/reports"));

module.exports = router;
