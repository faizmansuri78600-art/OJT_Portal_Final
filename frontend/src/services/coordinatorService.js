import api, { unwrap } from "./api.js";

// OWNER: Noziya
// One function per API call. Pages import from here and NEVER call axios/fetch directly.
// Every function returns the "data" part of { success, data, message, code }. Errors are thrown: use getErrorMessage(err).

// GET /coordinator/dashboard
export const getCoordinatorDashboard = () => api.get("/coordinator/dashboard").then(unwrap);

// GET /coordinator/students  (verificationStatus filter)
export const listStudents = (params) => api.get("/coordinator/students", { params }).then(unwrap);

// PATCH /coordinator/students/:id/verify  ({ action: 'Verify'|'Reject', reason } reason required for Reject)
export const decideStudent = (id, body) => api.patch(`/coordinator/students/${id}/verify`, body).then(unwrap);

// GET /coordinator/companies  (approvalStatus filter)
export const listCompanies = (params) => api.get("/coordinator/companies", { params }).then(unwrap);

// PATCH /coordinator/companies/:id/decision  ({ decision: 'Approve'|'Reject'|'Suspend', reason } reason required for Reject; 409 = already processed)
export const decideCompany = (id, body) => api.patch(`/coordinator/companies/${id}/decision`, body).then(unwrap);

// GET /coordinator/pending-assignments  (Offer Accepted, no placement yet)
export const listPendingAssignments = (params) => api.get("/coordinator/pending-assignments", { params }).then(unwrap);

// GET /coordinator/mentors  (mentors with active load)
export const listMentors = () => api.get("/coordinator/mentors").then(unwrap);

// POST /coordinator/mentor-assignments  ({ applicationId, facultyId })
export const assignMentor = (body) => api.post("/coordinator/mentor-assignments", body).then(unwrap);

// PATCH /coordinator/mentor-assignments/:ojtId  ({ facultyId, reason })
export const reassignMentor = (ojtId, body) => api.patch(`/coordinator/mentor-assignments/${ojtId}`, body).then(unwrap);

// GET /coordinator/ojt  (department, companyId, facultyId, status, page, limit)
export const listTracking = (params) => api.get("/coordinator/ojt", { params }).then(unwrap);

// PATCH /coordinator/ojt/:id  ({ action: 'extend'|'terminate'|'cancel', endDate (extend), reason (terminate required) })
export const updatePlacement = (id, body) => api.patch(`/coordinator/ojt/${id}`, body).then(unwrap);

// GET /coordinator/termination-requests
export const listTerminationRequests = (params) => api.get("/coordinator/termination-requests", { params }).then(unwrap);

// GET /coordinator/results  (resultStatus Ready | Finalized)
export const listResults = (params) => api.get("/coordinator/results", { params }).then(unwrap);

// POST /coordinator/results/:ojtId/finalize
export const finalizeResult = (ojtId) => api.post(`/coordinator/results/${ojtId}/finalize`).then(unwrap);

// GET /coordinator/reports  (consolidated report data)
export const getCoordinatorReports = (params) => api.get("/coordinator/reports", { params }).then(unwrap);

// GET /coordinator/reports  (same path with params.format = csv | pdf)
export const exportCoordinatorReport = (params) => api.get("/coordinator/reports", { params, responseType: "blob" }).then((r) => r.data);
