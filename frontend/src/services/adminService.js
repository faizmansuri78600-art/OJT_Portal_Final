import api, { unwrap } from "./api.js";

// OWNER: Faizan
// One function per API call. Pages import from here and NEVER call axios/fetch directly.
// Every function returns the "data" part of { success, data, message, code }. Errors are thrown: use getErrorMessage(err).

// GET /admin/dashboard
export const getAdminDashboard = () => api.get("/admin/dashboard").then(unwrap);

// GET /admin/users  (role, status, page, limit)
export const listUsers = (params) => api.get("/admin/users", { params }).then(unwrap);

// POST /admin/users  (Faculty | CollegeCoordinator | Administrator)
export const createUser = (body) => api.post("/admin/users", body).then(unwrap);

// PATCH /admin/users/:id  ({ action: 'suspend'|'reactivate'|'delete' })
export const updateUser = (id, body) => api.patch(`/admin/users/${id}`, body).then(unwrap);

// POST /admin/users/:id/reset-password
export const resetUserPassword = (id) => api.post(`/admin/users/${id}/reset-password`).then(unwrap);

// GET /admin/analytics
export const getAnalytics = () => api.get("/admin/analytics").then(unwrap);

// GET /admin/reports
export const getAdminReports = (params) => api.get("/admin/reports", { params }).then(unwrap);

// GET /admin/export/:type  (type: users | applications | ojt | evaluations -> CSV Blob)
export const exportData = (type) => api.get(`/admin/export/${type}`, { responseType: "blob" }).then((r) => r.data);

// GET /admin/settings
export const getSettings = () => api.get("/admin/settings").then(unwrap);

// PUT /admin/settings  (requiredHours, dailyMaxHours, mentorLimit, passMark, offerValidityDays, academicYear)
export const updateSettings = (body) => api.put("/admin/settings", body).then(unwrap);

// GET /admin/audit-log
export const listAuditLog = (params) => api.get("/admin/audit-log", { params }).then(unwrap);

// POST /admin/overrides/company/:id/reopen  ({ reason })
export const reopenCompany = (id, body) => api.post(`/admin/overrides/company/${id}/reopen`, body).then(unwrap);

// POST /admin/overrides/evaluation/:ojtId/unlock  ({ reason })
export const unlockEvaluation = (ojtId, body) => api.post(`/admin/overrides/evaluation/${ojtId}/unlock`, body).then(unwrap);

// PATCH /certificates/:id/revoke  ({ reason })
export const revokeCertificate = (id, body) => api.patch(`/certificates/${id}/revoke`, body).then(unwrap);
