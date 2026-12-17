import axios from "axios";

// The ONLY file that knows the API base URL. Pages never call fetch/axios directly: use services/*.js.
const api = axios.create({ baseURL: import.meta.env.VITE_API_URL || "http://localhost:5000/api", timeout: 30000 });

api.interceptors.request.use((config) => {
  const token = localStorage.getItem("token");
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

// 401 => session expired: clear and go to login (scenario S39)
api.interceptors.response.use(
  (res) => res,
  (err) => {
    if (err.response && err.response.status === 401) {
      localStorage.removeItem("token");
      localStorage.removeItem("user");
      if (!window.location.pathname.startsWith("/login")) window.location.href = "/login?expired=1";
    }
    return Promise.reject(err);
  }
);

// Backend envelope: { success, data, message, code }. Services return only `data`.
export const unwrap = (res) => res.data.data;

// Message to show the user. Backend errors carry a safe `message` and a `code` (for example NOT_IMPLEMENTED, VALIDATION_ERROR).
export function getErrorMessage(err, fallback = "Something went wrong. Please try again.") {
  if (err?.response?.data?.message) return err.response.data.message;
  if (err?.code === "ERR_NETWORK" || err?.message === "Network Error") return "Cannot reach the server. Check your connection and retry.";
  if (err?.code === "ECONNABORTED") return "The server took too long to answer. Please retry.";
  return fallback;
}

export const getErrorCode = (err) => err?.response?.data?.code || "";
export const getErrorStatus = (err) => err?.response?.status || 0;

export default api;

// Public website images: the API returns paths like "/public-media/abc.jpg". Turn them into a full URL (origin of VITE_API_URL).
export function assetUrl(path) {
  if (!path) return "";
  if (/^(https?:)?\/\//i.test(path) || path.startsWith("data:")) return path;
  const origin = String(api.defaults.baseURL || "").replace(/\/api\/?$/, "");
  return `${origin}${path.startsWith("/") ? "" : "/"}${path}`;
}
