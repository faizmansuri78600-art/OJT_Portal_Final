import api, { unwrap } from "./api.js";

// OWNER: Safwan
// One function per API call. Pages import from here and NEVER call axios/fetch directly.
// Every function returns the "data" part of { success, data, message, code }. Errors are thrown: use getErrorMessage(err).

// GET /students/me
export const getMyProfile = () => api.get("/students/me").then(unwrap);

// PUT /students/me  (only name, department, year, cgpa, phone, skills[])
export const updateMyProfile = (body) => api.put("/students/me", body).then(unwrap);

// POST /students/me/resume  (FormData field name 'file' (PDF/DOCX, max 5 MB))
export const uploadResume = (formData) => api.post("/students/me/resume", formData, { headers: { "Content-Type": "multipart/form-data" } }).then(unwrap);

// GET /opportunities  (keyword, company, location, mode, duration, skills, page, limit -> { items,page,limit,total })
export const listOpportunities = (params) => api.get("/opportunities", { params }).then(unwrap);

// GET /opportunities/:id  (details + apply eligibility)
export const getOpportunity = (id) => api.get(`/opportunities/${id}`).then(unwrap);

// POST /applications  ({ opportunityId, coverNote? })
export const applyToOpportunity = (body) => api.post("/applications", body).then(unwrap);

// GET /applications/mine  (status, page, limit)
export const getMyApplications = (params) => api.get("/applications/mine", { params }).then(unwrap);

// PATCH /applications/:id/withdraw  (only before Selected)
export const withdrawApplication = (id) => api.patch(`/applications/${id}/withdraw`).then(unwrap);

// PATCH /applications/:id/respond  ({ action: 'accept' | 'decline' })
export const respondToOffer = (id, body) => api.patch(`/applications/${id}/respond`, body).then(unwrap);

// GET /ojt/mine  (placement, hours, mentor, supervisor)
export const getMyOjt = () => api.get("/ojt/mine").then(unwrap);
