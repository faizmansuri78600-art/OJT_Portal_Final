import api, { unwrap } from "./api.js";

// OWNER: Junaid
// One function per API call. Pages import from here and NEVER call axios/fetch directly.
// Every function returns the "data" part of { success, data, message, code }. Errors are thrown: use getErrorMessage(err).

// POST /auth/register
//  Student: plain JSON object.
//  Company: FormData; the proof file is accepted under "proof" (the backend field). A "file" field is renamed for you.
export const register = (payload) => {
  if (payload instanceof FormData) {
    if (payload.has("file") && !payload.has("proof")) {
      payload.append("proof", payload.get("file"));
      payload.delete("file");
    }
    return api.post("/auth/register", payload, { headers: { "Content-Type": "multipart/form-data" } }).then(unwrap);
  }
  return api.post("/auth/register", payload).then(unwrap);
};

// POST /auth/login  ({ email, password } -> { token, user:{ id,name,email,role,mustChangePassword } })
export const login = (body) => api.post("/auth/login", body).then(unwrap);

// GET /auth/verify-email/:token  (64 hex characters, valid 24 h, activates the account)
export const verifyEmail = (token) => api.get(`/auth/verify-email/${token}`).then(unwrap);

// POST /auth/resend-verification  ({ email }  generic response)
export const resendVerification = (body) => api.post("/auth/resend-verification", body).then(unwrap);

// POST /auth/forgot-password  ({ email }  same message always)
export const forgotPassword = (body) => api.post("/auth/forgot-password", body).then(unwrap);

// POST /auth/reset-password  The backend field is "newPassword". Both { token, newPassword } and { token, password } work here.
export const resetPassword = ({ token, newPassword, password }) =>
  api.post("/auth/reset-password", { token, newPassword: newPassword ?? password }).then(unwrap);

// GET /auth/me  (current user + profile)
export const me = () => api.get("/auth/me").then(unwrap);

// POST /auth/change-password  ({ oldPassword, newPassword })
export const changePassword = (body) => api.post("/auth/change-password", body).then(unwrap);

// POST /auth/logout  (client also clears token)
export const logout = () => api.post("/auth/logout").then(unwrap);
