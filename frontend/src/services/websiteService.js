import api, { unwrap } from "./api.js";

// OWNER: Faizan, Junaid, Safwan, Ayesha (one section each)
// One function per API call. Pages import from here and NEVER call axios/fetch directly.
// Every function returns the "data" part of { success, data, message, code }. Errors are thrown: use getErrorMessage(err).

// GET /admin/website/dashboard  (W1 Faizan)
export const getWebsiteDashboard = () => api.get("/admin/website/dashboard").then(unwrap);

// GET /admin/website/site  (W2 Faizan)
export const getSiteSettings = () => api.get("/admin/website/site").then(unwrap);

// PUT /admin/website/site  (W3 Faizan)
export const updateSiteSettings = (body) => api.put("/admin/website/site", body).then(unwrap);

// GET /admin/website/pages  (W4 Faizan)
export const listPages = () => api.get("/admin/website/pages").then(unwrap);

// PUT /admin/website/pages/:pageKey  (W5 { version, sections[] } 409 = changed by someone else)
export const savePageDraft = (pageKey, body) => api.put(`/admin/website/pages/${pageKey}`, body).then(unwrap);

// PATCH /admin/website/pages/:pageKey/publish  (W6 { version })
export const publishPage = (pageKey, body) => api.patch(`/admin/website/pages/${pageKey}/publish`, body).then(unwrap);

// POST /admin/website/pages/:pageKey/rollback  (W7 { version })
export const rollbackPage = (pageKey, body) => api.post(`/admin/website/pages/${pageKey}/rollback`, body).then(unwrap);

// GET /admin/website/messages  (W26 Faizan  status, page, limit)
export const listMessages = (params) => api.get("/admin/website/messages", { params }).then(unwrap);

// GET /admin/website/messages/:id  (W27 marks New -> Read)
export const getMessage = (id) => api.get(`/admin/website/messages/${id}`).then(unwrap);

// PATCH /admin/website/messages/:id  (W28 { status: Replied|Closed, internalNote? })
export const updateMessage = (id, body) => api.patch(`/admin/website/messages/${id}`, body).then(unwrap);

// POST /admin/website/media  (W23 Junaid  FormData field 'file' + altText)
export const uploadMedia = (formData) => api.post("/admin/website/media", formData, { headers: { "Content-Type": "multipart/form-data" } }).then(unwrap);

// GET /admin/website/media  (W24 Junaid)
export const listMedia = (params) => api.get("/admin/website/media", { params }).then(unwrap);

// DELETE /admin/website/media/:id  (W25 Junaid  409 if used)
export const deleteMedia = (id) => api.delete(`/admin/website/media/${id}`).then(unwrap);

// GET /admin/website/stories  (W13 Safwan)
export const listStories = (params) => api.get("/admin/website/stories", { params }).then(unwrap);

// POST /admin/website/stories  (W14 Safwan)
export const createStory = (body) => api.post("/admin/website/stories", body).then(unwrap);

// PUT /admin/website/stories/:id  (W15 Safwan)
export const updateStory = (id, body) => api.put(`/admin/website/stories/${id}`, body).then(unwrap);

// PATCH /admin/website/stories/:id/status  (W16 { action: 'publish'|'archive' } 400 = consent required)
export const changeStoryStatus = (id, body) => api.patch(`/admin/website/stories/${id}/status`, body).then(unwrap);

// DELETE /admin/website/stories/:id  (W17 Draft only)
export const deleteStory = (id) => api.delete(`/admin/website/stories/${id}`).then(unwrap);

// GET /admin/website/partners  (W18 Safwan)
export const listPartners = (params) => api.get("/admin/website/partners", { params }).then(unwrap);

// POST /admin/website/partners  (W19 Safwan)
export const createPartner = (body) => api.post("/admin/website/partners", body).then(unwrap);

// PUT /admin/website/partners/:id  (W20 Safwan)
export const updatePartner = (id, body) => api.put(`/admin/website/partners/${id}`, body).then(unwrap);

// PATCH /admin/website/partners/:id/status  (W21 { action: 'publish'|'archive' })
export const changePartnerStatus = (id, body) => api.patch(`/admin/website/partners/${id}/status`, body).then(unwrap);

// DELETE /admin/website/partners/:id  (W22 Draft only)
export const deletePartner = (id) => api.delete(`/admin/website/partners/${id}`).then(unwrap);

// GET /website/news  (N1 Ayesha (Admin + Coordinator) status, category)
export const listNews = (params) => api.get("/website/news", { params }).then(unwrap);

// POST /website/news  (N2 Ayesha)
export const createNews = (body) => api.post("/website/news", body).then(unwrap);

// PUT /website/news/:id  (N3 Ayesha)
export const updateNews = (id, body) => api.put(`/website/news/${id}`, body).then(unwrap);

// PATCH /website/news/:id/status  (N4 Ayesha { action: 'publish'|'archive' })
export const changeNewsStatus = (id, body) => api.patch(`/website/news/${id}/status`, body).then(unwrap);

// DELETE /website/news/:id  (N5 Ayesha Draft only)
export const deleteNews = (id) => api.delete(`/website/news/${id}`).then(unwrap);

// GET /admin/website/faqs  (W8 Ayesha)
export const listFaqs = (params) => api.get("/admin/website/faqs", { params }).then(unwrap);

// POST /admin/website/faqs  (W9 Ayesha)
export const createFaq = (body) => api.post("/admin/website/faqs", body).then(unwrap);

// PUT /admin/website/faqs/:id  (W10 Ayesha)
export const updateFaq = (id, body) => api.put(`/admin/website/faqs/${id}`, body).then(unwrap);

// PATCH /admin/website/faqs/:id/status  (W11 Ayesha { action: 'publish'|'archive' })
export const changeFaqStatus = (id, body) => api.patch(`/admin/website/faqs/${id}/status`, body).then(unwrap);

// DELETE /admin/website/faqs/:id  (W12 Ayesha Draft only)
export const deleteFaq = (id) => api.delete(`/admin/website/faqs/${id}`).then(unwrap);

// Compatibility name used by admin/ContactMessages.jsx (GET /admin/website/messages/:id marks New -> Read). Prefer getMessage in new code.
export const openMessage = getMessage;
