const router = require("express").Router();
const { authenticate } = require("../middleware/authenticate");
const { authorize } = require("../middleware/authorize");
const { ROLES } = require("../constants/roles");
const todo = require("../utils/notImplemented");

// OWNER: Faizan  (Foundation, Models, Admin)
// Replace todo(...) with the real controller. Keep the middleware order: authenticate -> authorize -> validate -> controller.

// Counts for admin dashboard.
router.get("/admin/dashboard", authenticate, authorize(ROLES.ADMIN), todo("Faizan", "GET /admin/dashboard"));

// Filters: role, status; pagination.
router.get("/admin/users", authenticate, authorize(ROLES.ADMIN), todo("Faizan", "GET /admin/users"));

// Create Faculty / CollegeCoordinator / Administrator (user + profile, temp password, mustChangePassword).
router.post("/admin/users", authenticate, authorize(ROLES.ADMIN), todo("Faizan", "POST /admin/users"));

// Suspend / reactivate / soft-delete. Last admin and self cannot be suspended or deleted.
router.patch("/admin/users/:id", authenticate, authorize(ROLES.ADMIN), todo("Faizan", "PATCH /admin/users/:id"));

// Temp password + mustChangePassword.
router.post("/admin/users/:id/reset-password", authenticate, authorize(ROLES.ADMIN), todo("Faizan", "POST /admin/users/:id/reset-password"));

// Totals + department-wise and company-wise charts data.
router.get("/admin/analytics", authenticate, authorize(ROLES.ADMIN), todo("Faizan", "GET /admin/analytics"));

// System-wide reports.
router.get("/admin/reports", authenticate, authorize(ROLES.ADMIN), todo("Faizan", "GET /admin/reports"));

// CSV export: users, applications, ojt, evaluations.
router.get("/admin/export/:type", authenticate, authorize(ROLES.ADMIN), todo("Faizan", "GET /admin/export/:type"));

// settings document _id=global.
router.get("/admin/settings", authenticate, authorize(ROLES.ADMIN), todo("Faizan", "GET /admin/settings"));

// Affects NEW placements only. Writes audit log.
router.put("/admin/settings", authenticate, authorize(ROLES.ADMIN), todo("Faizan", "PUT /admin/settings"));

// Append-only log.
router.get("/admin/audit-log", authenticate, authorize(ROLES.ADMIN), todo("Faizan", "GET /admin/audit-log"));

// Reason required. Audit log.
router.post("/admin/overrides/company/:id/reopen", authenticate, authorize(ROLES.ADMIN), todo("Faizan", "POST /admin/overrides/company/:id/reopen"));

// Reason required. Audit log.
router.post("/admin/overrides/evaluation/:ojtId/unlock", authenticate, authorize(ROLES.ADMIN), todo("Faizan", "POST /admin/overrides/evaluation/:ojtId/unlock"));

// Reason required. status=Revoked. Audit log.
router.patch("/certificates/:id/revoke", authenticate, authorize(ROLES.ADMIN), todo("Faizan", "PATCH /certificates/:id/revoke"));

module.exports = router;
