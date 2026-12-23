import api, { unwrap } from "./api.js";

// OWNER: Hafsa
// One function per API call. Pages import from here and NEVER call axios/fetch directly.
// Every function returns the "data" part of { success, data, message, code }. Errors are thrown: use getErrorMessage(err).

// GET /company/dashboard
export const getCompanyDashboard = () => api.get("/company/dashboard").then(unwrap);

// GET /companies/me  (own company + coordinator + approvalStatus)
export const getMyCompany = () => api.get("/companies/me").then(unwrap);

// PUT /companies/me  (FormData: text fields + optional logo file (field 'logo'))
export const updateMyCompany = (formData) => api.put("/companies/me", formData, { headers: { "Content-Type": "multipart/form-data" } }).then(unwrap);

// GET /companies/me/coordinators  (supervisor choices)
export const listColleagues = () => api.get("/companies/me/coordinators").then(unwrap);

// GET /company/opportunities  (status, page, limit)
export const listMyOpportunities = (params) => api.get("/company/opportunities", { params }).then(unwrap);

// POST /opportunities  (status Draft | Open)
export const createOpportunity = (body) => api.post("/opportunities", body).then(unwrap);

// PUT /opportunities/:id
export const updateOpportunity = (id, body) => api.put(`/opportunities/${id}`, body).then(unwrap);

// PATCH /opportunities/:id/publish  (Draft -> Open)
export const publishOpportunity = (id) => api.patch(`/opportunities/${id}/publish`).then(unwrap);

// PATCH /opportunities/:id/close
export const closeOpportunity = (id) => api.patch(`/opportunities/${id}/close`).then(unwrap);

// GET /company/applications  (opportunityId, status, page, limit)
export const listApplications = (params) => api.get("/company/applications", { params }).then(unwrap);

// GET /company/applications/:id  (applicant detail + resume link)
export const getApplication = (id) => api.get(`/company/applications/${id}`).then(unwrap);

// PATCH /company/applications/:id/status  ({ status: 'Under Review'|'Selected'|'Rejected', reason? (required for Rejected) })
export const changeApplicationStatus = (id, body) => api.patch(`/company/applications/${id}/status`, body).then(unwrap);

// GET /company/ojt  (status, page, limit)
export const listPlacements = (params) => api.get("/company/ojt", { params }).then(unwrap);

// PATCH /company/ojt/:id/confirm-joining  ({ startDate, endDate, supervisorId? })
export const confirmJoining = (id, body) => api.patch(`/company/ojt/${id}/confirm-joining`, body).then(unwrap);

// POST /company/ojt/:id/request-termination  ({ reason })
export const requestTermination = (id, body) => api.post(`/company/ojt/${id}/request-termination`, body).then(unwrap);

// GET /company/evaluations/:ojtId
export const getCompanyEvaluation = (ojtId) => api.get(`/company/evaluations/${ojtId}`).then(unwrap);

// PUT /company/evaluations/:ojtId  ({ performanceMarks 0-20, punctualityMarks 0-10 } step 0.5)
export const saveCompanyEvaluation = (ojtId, body) => api.put(`/company/evaluations/${ojtId}`, body).then(unwrap);

// POST /company/evaluations/:ojtId/submit  (read-only after submit)
export const submitCompanyEvaluation = (ojtId) => api.post(`/company/evaluations/${ojtId}/submit`).then(unwrap);

// POST /company/certificates/:ojtId/issue  (only when result Finalized and total >= pass mark)
export const issueCertificate = (ojtId) => api.post(`/company/certificates/${ojtId}/issue`).then(unwrap);

// GET /company/attendance  (pending entries grouped by student / date)
export const listPendingAttendance = (params) => api.get("/company/attendance", { params }).then(unwrap);

// PATCH /company/attendance/:id  ({ action: 'approve'|'reject', reason } (not built yet by Sameer: confirm the body in his PR))
export const reviewAttendance = (id, body) => api.patch(`/company/attendance/${id}`, body).then(unwrap);

// POST /company/attendance  (missed entry for a student (addedByCompany))
export const addMissedAttendance = (body) => api.post("/company/attendance", body).then(unwrap);
