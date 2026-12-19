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
