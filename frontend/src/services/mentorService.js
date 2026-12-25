import api, { unwrap } from "./api.js";

// OWNER: Ayesha
// One function per API call. Pages import from here and NEVER call axios/fetch directly.
// Every function returns the "data" part of { success, data, message, code }. Errors are thrown: use getErrorMessage(err).

// GET /mentor/dashboard
export const getMentorDashboard = () => api.get("/mentor/dashboard").then(unwrap);

// GET /mentor/students
export const listAssignedStudents = (params) => api.get("/mentor/students", { params }).then(unwrap);

// GET /mentor/students/:ojtId
export const getAssignedStudent = (ojtId) => api.get(`/mentor/students/${ojtId}`).then(unwrap);

// GET /mentor/students/:ojtId/pdf  (file download, returns a Blob)
export const downloadStudentPdf = (ojtId) => api.get(`/mentor/students/${ojtId}/pdf`, { responseType: "blob" }).then((r) => r.data);

// GET /mentor/diary
export const listSubmittedDiaries = (params) => api.get("/mentor/diary", { params }).then(unwrap);

// PATCH /mentor/diary/:id/review  ({ status: 'Approved'|'Changes Requested', facultyRemarks } remark required for Changes Requested)
export const reviewDiary = (id, body) => api.patch(`/mentor/diary/${id}/review`, body).then(unwrap);

// GET /mentor/reports
export const listFinalReports = (params) => api.get("/mentor/reports", { params }).then(unwrap);

// PATCH /mentor/reports/:id/review  (same body as diary review)
export const reviewFinalReport = (id, body) => api.patch(`/mentor/reports/${id}/review`, body).then(unwrap);

// GET /mentor/evaluations/:ojtId
export const getCollegeEvaluation = (ojtId) => api.get(`/mentor/evaluations/${ojtId}`).then(unwrap);

// PUT /mentor/evaluations/:ojtId  ({ weeklyReportMarks 0-15, finalReportMarks 0-20, vivaMarks 0-15 } whole numbers)
export const saveCollegeEvaluation = (ojtId, body) => api.put(`/mentor/evaluations/${ojtId}`, body).then(unwrap);

// POST /mentor/evaluations/:ojtId/submit
export const submitCollegeEvaluation = (ojtId) => api.post(`/mentor/evaluations/${ojtId}/submit`).then(unwrap);
