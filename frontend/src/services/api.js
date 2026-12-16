import axios from "axios";

// The ONLY file that knows the API base URL. Pages never call fetch/axios directly: use services/*.js.
const api = axios.create({ baseURL: import.meta.env.VITE_API_URL || "http://localhost:5000/api", timeout: 30000 });

api.interceptors.request.use((config) => {
  const token = localStorage.getItem("token");
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

// Errors of blob requests (certificate / export / private file) arrive as a Blob. Read the JSON inside so getErrorMessage() works.
async function readBlobError(err) {
  const blob = err?.response?.data;
  if (blob instanceof Blob && blob.type.includes("json")) {
    try { err.response.data = JSON.parse(await blob.text()); } catch { /* keep the blob */ }
  }
}

// Only these backend codes mean "your session is over". A wrong password at login is also a 401 (INVALID_CREDENTIALS) and must NOT log anybody out.
const SESSION_CODES = ["UNAUTHORIZED", "TOKEN_INVALID", "ACCOUNT_INACTIVE"];

api.interceptors.response.use(
  (res) => res,
  async (err) => {
    await readBlobError(err);
    const status = err.response?.status;
    const code = err.response?.data?.code;
    if (status === 401 && SESSION_CODES.includes(code) && localStorage.getItem("token")) {
      localStorage.removeItem("token");
      localStorage.removeItem("user");
      if (!window.location.pathname.startsWith("/login")) window.location.href = "/login?expired=1"; // scenario S39
    }
    return Promise.reject(err);
  }
);

// Backend envelope: { success, data, message, code }. Services return only `data`.
export const unwrap = (res) => res.data.data;

// Message to show the user. Backend errors carry a safe `message` and a `code` (NOT_IMPLEMENTED, VALIDATION_ERROR ...).
export function getErrorMessage(err, fallback = "Something went wrong. Please try again.") {
  if (err?.response?.data?.message) return err.response.data.message;
  if (err?.code === "ERR_NETWORK" || err?.message === "Network Error") return "Cannot reach the server. Check your connection and retry.";
  if (err?.code === "ECONNABORTED") return "The server took too long to answer. Please retry.";
  if (err?.response?.status === 429) return "Too many requests. Please wait a minute and try again.";
  return fallback;
}

export const getErrorCode = (err) => err?.response?.data?.code || "";
export const getErrorStatus = (err) => err?.response?.status || 0;
export const isNotImplemented = (err) => getErrorStatus(err) === 501 || getErrorCode(err) === "NOT_IMPLEMENTED";

export default api;

// Public website images: the API returns paths like "/public-media/abc.jpg". Turn them into a full URL (origin of VITE_API_URL).
export function assetUrl(path) {
  if (!path) return "";
  if (/^(https?:)?\/\//i.test(path) || path.startsWith("data:")) return path;
  const origin = String(api.defaults.baseURL || "").replace(/\/api\/?$/, "");
  return `${origin}${path.startsWith("/") ? "" : "/"}${path}`;
}
