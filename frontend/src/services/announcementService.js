import api, { unwrap } from "./api.js";

// OWNER: Ayesha (used by Noziya's page)
// One function per API call. Pages import from here and NEVER call axios/fetch directly.
// Every function returns the "data" part of { success, data, message, code }. Errors are thrown: use getErrorMessage(err).

// GET /announcements  (filtered by audience and expiry for my role)
export const listAnnouncements = (params) => api.get("/announcements", { params }).then(unwrap);

// POST /announcements  ({ title, message, audience: All|Students|Companies|Mentors, expiresOn? (YYYY-MM-DD) })
export const createAnnouncement = (body) => api.post("/announcements", body).then(unwrap);

// PUT /announcements/:id
export const updateAnnouncement = (id, body) => api.put(`/announcements/${id}`, body).then(unwrap);

// DELETE /announcements/:id
export const deleteAnnouncement = (id) => api.delete(`/announcements/${id}`).then(unwrap);
