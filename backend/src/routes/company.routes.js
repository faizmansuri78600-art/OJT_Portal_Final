const router = require("express").Router();
const { authenticate } = require("../middleware/authenticate");
const { authorize } = require("../middleware/authorize");
const { ROLES } = require("../constants/roles");
const todo = require("../utils/notImplemented");

// OWNER: Hafsa  (Company)
// Replace todo(...) with the real controller. Keep the middleware order: authenticate -> authorize -> validate -> controller.

// Counts: applicants, pending attendance, ongoing students.
router.get("/company/dashboard", authenticate, authorize(ROLES.COMPANY), todo("Hafsa", "GET /company/dashboard"));

// Own company + coordinator.
router.get("/companies/me", authenticate, authorize(ROLES.COMPANY), todo("Hafsa", "GET /companies/me"));

// Update profile, logo, proof.
router.put("/companies/me", authenticate, authorize(ROLES.COMPANY), todo("Hafsa", "PUT /companies/me"));

// Colleagues who can be chosen as supervisor.
router.get("/companies/me/coordinators", authenticate, authorize(ROLES.COMPANY), todo("Hafsa", "GET /companies/me/coordinators"));

// Own opportunities with applicant counts.
router.get("/company/opportunities", authenticate, authorize(ROLES.COMPANY), todo("Hafsa", "GET /company/opportunities"));

// Only approved company (403 otherwise). Draft or Open.
router.post("/opportunities", authenticate, authorize(ROLES.COMPANY), todo("Hafsa", "POST /opportunities"));

// Own only. Seats cannot go below seatsFilled.
router.put("/opportunities/:id", authenticate, authorize(ROLES.COMPANY), todo("Hafsa", "PUT /opportunities/:id"));

// Draft -> Open.
router.patch("/opportunities/:id/publish", authenticate, authorize(ROLES.COMPANY), todo("Hafsa", "PATCH /opportunities/:id/publish"));

// Stops new applications only. No delete if applications exist.
router.patch("/opportunities/:id/close", authenticate, authorize(ROLES.COMPANY), todo("Hafsa", "PATCH /opportunities/:id/close"));

// Own opportunities only; filters.
router.get("/company/applications", authenticate, authorize(ROLES.COMPANY), todo("Hafsa", "GET /company/applications"));

// Applicant detail + resume link.
router.get("/company/applications/:id", authenticate, authorize(ROLES.COMPANY), todo("Hafsa", "GET /company/applications/:id"));

// Under Review -> Selected | Rejected (reason). Selected blocked if seats full; sets offerExpiresOn.
router.patch("/company/applications/:id/status", authenticate, authorize(ROLES.COMPANY), todo("Hafsa", "PATCH /company/applications/:id/status"));

// Own placements (Assigned/Ongoing/Completed...).
router.get("/company/ojt", authenticate, authorize(ROLES.COMPANY), todo("Hafsa", "GET /company/ojt"));

// Needs mentor assigned. startDate, endDate, supervisorId of SAME company. Assigned -> Ongoing.
router.patch("/company/ojt/:id/confirm-joining", authenticate, authorize(ROLES.COMPANY), todo("Hafsa", "PATCH /company/ojt/:id/confirm-joining"));

// Reason required. Coordinator decides.
router.post("/company/ojt/:id/request-termination", authenticate, authorize(ROLES.COMPANY), todo("Hafsa", "POST /company/ojt/:id/request-termination"));

// Own evaluation draft/submitted.
router.get("/company/evaluations/:ojtId", authenticate, authorize(ROLES.COMPANY), todo("Hafsa", "GET /company/evaluations/:ojtId"));

// Performance 0-20, Punctuality 0-10. hoursMarks computed by server.
router.put("/company/evaluations/:ojtId", authenticate, authorize(ROLES.COMPANY), todo("Hafsa", "PUT /company/evaluations/:ojtId"));

// companyStatus=Submitted; if collegeStatus also Submitted -> resultStatus Ready; notify coordinator.
router.post("/company/evaluations/:ojtId/submit", authenticate, authorize(ROLES.COMPANY), todo("Hafsa", "POST /company/evaluations/:ojtId/submit"));

// Only if resultStatus=Finalized and totalMarks >= passMark and OJT Completed. Generates PDF (Junaid's util).
router.post("/company/certificates/:ojtId/issue", authenticate, authorize(ROLES.COMPANY), todo("Hafsa", "POST /company/certificates/:ojtId/issue"));

module.exports = router;
