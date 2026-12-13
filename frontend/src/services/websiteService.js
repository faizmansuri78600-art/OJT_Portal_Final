import api from "./api.js";

// Administrator / Coordinator website management. One function per endpoint (W1 to W28, N1 to N5).
const data = (r) => r.data.data;

// W1 dashboard
export const getWebsiteDashboard = () => api.get("/admin/website/dashboard").then(data);

// W2, W3 site settings
export const getSiteSettings = () => api.get("/admin/website/site").then(data);
export const updateSiteSettings = (payload) => api.put("/admin/website/site", payload).then(data);

// W4 to W7 page content
export const listPages = () => api.get("/admin/website/pages").then(data);
export const savePageDraft = (pageKey, payload) => api.put(`/admin/website/pages/${pageKey}`, payload).then(data);
export const publishPage = (pageKey, version) => api.patch(`/admin/website/pages/${pageKey}/publish`, { version }).then(data);
export const rollbackPage = (pageKey, version) => api.post(`/admin/website/pages/${pageKey}/rollback`, { version }).then(data);

// W23 to W25 media library
export const listMedia = () => api.get("/admin/website/media").then(data);
export const uploadMedia = (file, altText) => {
  const form = new FormData();
  form.append("file", file);
  form.append("altText", altText || "");
  return api.post("/admin/website/media", form).then(data);
};
export const deleteMedia = (id) => api.delete(`/admin/website/media/${id}`).then(data);

// W26 to W28 contact messages
export const listMessages = (params) => api.get("/admin/website/messages", { params }).then(data);
export const openMessage = (id) => api.get(`/admin/website/messages/${id}`).then(data);
export const updateMessage = (id, payload) => api.patch(`/admin/website/messages/${id}`, payload).then(data);

// N1 to N5 news (Administrator and College Coordinator): used by the shared NewsEvents component
export const listNews = (params) => api.get("/website/news", { params }).then(data);
export const createNews = (payload) => api.post("/website/news", payload).then(data);
export const updateNews = (id, payload) => api.put(`/website/news/${id}`, payload).then(data);
export const setNewsStatus = (id, action) => api.patch(`/website/news/${id}/status`, { action }).then(data);
export const deleteNews = (id) => api.delete(`/website/news/${id}`).then(data);

// W8 to W22 FAQs, success stories, partner companies (same five routes each)
const crud = (base) => ({
  list: (params) => api.get(base, { params }).then(data),
  create: (payload) => api.post(base, payload).then(data),
  update: (id, payload) => api.put(`${base}/${id}`, payload).then(data),
  setStatus: (id, action) => api.patch(`${base}/${id}/status`, { action }).then(data),
  remove: (id) => api.delete(`${base}/${id}`).then(data),
});
export const faqs = crud("/admin/website/faqs");
export const stories = crud("/admin/website/stories");
export const partners = crud("/admin/website/partners");
