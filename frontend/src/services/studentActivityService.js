import api, { unwrap } from "./api.js";

// OWNER: Sameer
// One function per API call. Pages import from here and NEVER call axios/fetch directly.
// Every function returns the "data" part of { success, data, message, code }. Errors are thrown: use getErrorMessage(err).

// GET /students/me/dashboard  (hours progress, pending diary, unread count)
export const getStudentDashboard = () => api.get("/students/me/dashboard").then(unwrap);

// POST /attendance  ({ status, hoursLogged, taskNote }). The server uses today's date (IST)
export const markAttendance = ({ date, ...body }) => api.post("/attendance", body).then(unwrap); // the server sets today (IST); a "date" field would be rejected, so it is dropped here

// PUT /attendance/:id  (only while Pending or Rejected)
export const updateAttendance = (id, body) => api.put(`/attendance/${id}`, body).then(unwrap);

// GET /attendance/mine  (history + summary)
export const getMyAttendance = (params) => api.get("/attendance/mine", { params }).then(unwrap);

// GET /diary/mine  (own weekly reports)
export const getMyDiaries = (params) => api.get("/diary/mine", { params }).then(unwrap);

// POST /diary  (create draft for a week)
export const createDiary = (body) => api.post("/diary", body).then(unwrap);

// PUT /diary/:id  (only Draft or Changes Requested)
export const updateDiary = (id, body) => api.put(`/diary/${id}`, body).then(unwrap);

// POST /diary/:id/submit  (isLate computed by server)
export const submitDiary = (id) => api.post(`/diary/${id}/submit`).then(unwrap);

// POST /reports/final  (FormData field 'file' (PDF/DOCX, max 10 MB))
export const uploadFinalReport = (formData) => api.post("/reports/final", formData, { headers: { "Content-Type": "multipart/form-data" } }).then(unwrap);

// GET /reports/mine  (status + remarks)
export const getMyFinalReport = () => api.get("/reports/mine").then(unwrap);

// GET /certificates/mine
export const getMyCertificates = () => api.get("/certificates/mine").then(unwrap);

// GET /certificates/:id/download  (PDF Blob; allowed: student, company, mentor, coordinator, admin)
export const downloadCertificate = (id) => api.get(`/certificates/${id}/download`, { responseType: "blob" }).then((r) => r.data);
