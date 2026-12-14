import api, { unwrap } from "./api.js";

// OWNER: Junaid
// One function per API call. Pages import from here and NEVER call axios/fetch directly.
// Every function returns the "data" part of { success, data, message, code }. Errors are thrown: use getErrorMessage(err).

// POST /auth/register  (Student: JSON object. Company: FormData with proof file (field name 'file'). role = Student | CompanyCoordinator only)
export const register = (payload) =>
  payload instanceof FormData
    ? api.post("/auth/register", payload, { headers: { "Content-Type": "multipart/form-data" } }).then(unwrap)
    : api.post("/auth/register", payload).then(unwrap);

// POST /auth/login  ({ email, password } -> { token, user:{ id,name,email,role,mustChangePassword } })
export const login = (body) => api.post("/auth/login", body).then(unwrap);

// GET /auth/verify-email/:token  (activates account)
export const verifyEmail = (token) => api.get(`/auth/verify-email/${token}`).then(unwrap);

// POST /auth/resend-verification  ({ email }  generic response)
export const resendVerification = (body) => api.post("/auth/resend-verification", body).then(unwrap);

// POST /auth/forgot-password  ({ email }  same message always)
export const forgotPassword = (body) => api.post("/auth/forgot-password", body).then(unwrap);

// POST /auth/reset-password  ({ token, password })
export const resetPassword = (body) => api.post("/auth/reset-password", body).then(unwrap);

// GET /auth/me  (current user + profile)
export const me = () => api.get("/auth/me").then(unwrap);

// POST /auth/change-password  ({ oldPassword, newPassword })
export const changePassword = (body) => api.post("/auth/change-password", body).then(unwrap);

// POST /auth/logout  (client also clears token)
export const logout = () => api.post("/auth/logout").then(unwrap);
