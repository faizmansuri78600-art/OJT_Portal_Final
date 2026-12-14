const router = require("express").Router();
const { authenticate } = require("../middleware/authenticate");
const { authorize } = require("../middleware/authorize");
const { validate } = require("../middleware/validate");
const { ROLES } = require("../constants/roles");
const v = require("../validators/admin.validator");
const c = require("../controllers/admin.controller");

// OWNER: Faizan  (Admin)
// Middleware order: authenticate -> authorize -> validate -> controller.
const admin = [authenticate, authorize(ROLES.ADMIN)];

// Counts for admin dashboard.
router.get("/admin/dashboard", ...admin, c.dashboard);

// Filters: role, status, q (email); pagination.
router.get("/admin/users", ...admin, validate(v.userList, "query"), c.listUsers);

// Create Faculty / CollegeCoordinator / Administrator (user + profile, temp password, mustChangePassword).
router.post("/admin/users", ...admin, validate(v.createUser), c.createUser);

// Suspend / reactivate / soft-delete. Last admin and self cannot be suspended or deleted.
router.patch("/admin/users/:id", ...admin, validate(v.userId, "params"), validate(v.patchUser), c.changeUserStatus);

// Temp password + mustChangePassword.
router.post("/admin/users/:id/reset-password", ...admin, validate(v.userId, "params"), c.resetUserPassword);

// Totals + department-wise and company-wise chart data.
router.get("/admin/analytics", ...admin, c.analytics);

// System-wide reports.
router.get("/admin/reports", ...admin, c.reports);

// CSV export: users, applications, ojt, evaluations.
router.get("/admin/export/:type", ...admin, validate(v.exportType, "params"), c.exportCsv);

// settings document _id=global.
router.get("/admin/settings", ...admin, c.getSettings);

// Affects NEW placements only. Writes audit log.
router.put("/admin/settings", ...admin, validate(v.putSettings), c.updateSettings);

// Append-only log.
router.get("/admin/audit-log", ...admin, validate(v.auditQuery, "query"), c.auditList);

// Reason required. Audit log.
router.post("/admin/overrides/company/:id/reopen", ...admin, validate(v.companyId, "params"), validate(v.reasonBody), c.reopenCompany);

// Reason required. Audit log.
router.post("/admin/overrides/evaluation/:ojtId/unlock", ...admin, validate(v.ojtId, "params"), validate(v.reasonBody), c.unlockEvaluation);

// Reason required. status=Revoked. Audit log.
router.patch("/certificates/:id/revoke", ...admin, validate(v.certId, "params"), validate(v.reasonBody), c.revokeCertificate);

module.exports = router;
