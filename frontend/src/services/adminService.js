// import api from "./api.js";

// // One function per API call of the admin module. Pages import from here. Example:
// // export const getMyApplications = () => api.get("/applications/mine").then((r) => r.data.data);
// export default api;





import api from "./api.js";

// Admin Dashboard
export const getAdminDashboard = () =>
  api.get("/admin/dashboard").then((response) => response.data.data);

// Admin Website - News & Events

// Get all news and events with optional filters.
export const getAdminNews = (params = {}) =>
  api.get("/admin/website/news", { params }).then((response) => response.data.data);

// Create a new news or event.
export const createAdminNews = (payload) =>
  api.post("/admin/website/news", payload).then((response) => response.data.data);

// Update an existing news or event.
export const updateAdminNews = (id, payload) =>
  api.put(`/admin/website/news/${id}`, payload).then((response) => response.data.data);

// Publish or archive a news or event.
export const updateAdminNewsStatus = (id, action) =>
  api.patch(`/admin/website/news/${id}/status`, { action }).then((response) => response.data.data);

// Delete a Draft news or event.
export const deleteAdminNews = (id) =>
  api.delete(`/admin/website/news/${id}`).then((response) => response.data.data);

export default api;

// Admin module (Faizan). Each returns the "data" part of the response.
const data = (r) => r.data.data;
export const listUsers = (params) => api.get("/admin/users", { params }).then(data);
export const createUser = (body) => api.post("/admin/users", body).then(data);
export const updateUser = (id, body) => api.patch(`/admin/users/${id}`, body).then(data);
export const resetUserPassword = (id) => api.post(`/admin/users/${id}/reset-password`).then(data);
export const getAnalytics = () => api.get("/admin/analytics").then(data);
export const getAdminReports = () => api.get("/admin/reports").then(data);
export const exportData = (type) => api.get(`/admin/export/${type}`, { responseType: "blob" }).then((r) => r.data);
export const getSettings = () => api.get("/admin/settings").then(data);
export const updateSettings = (body) => api.put("/admin/settings", body).then(data);
export const listAuditLog = (params) => api.get("/admin/audit-log", { params }).then(data);
export const reopenCompany = (id, body) => api.post(`/admin/overrides/company/${id}/reopen`, body).then(data);
export const unlockEvaluation = (id, body) => api.post(`/admin/overrides/evaluation/${id}/unlock`, body).then(data);
export const revokeCertificate = (id, body) => api.patch(`/certificates/${id}/revoke`, body).then(data);
