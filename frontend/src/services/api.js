import axios from "axios";

// The ONLY file that knows the API base URL. Pages never call fetch/axios directly: use services/*.js.
const API_URL = import.meta.env.VITE_API_URL || "http://localhost:5000/api";
// 15 s timeout: a slow or stopped backend ends in a friendly error with Retry, never an endless spinner (S65).
const api = axios.create({ baseURL: API_URL, timeout: 15000 });

// Website images are served by the backend at /public-media/<file> (not under /api). The database stores only media ids.
export const assetUrl = (path) => (path ? API_URL.replace(/\/api\/?$/, "") + path : null);

api.interceptors.request.use((config) => {
  const token = localStorage.getItem("token");
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

// 401 => session expired: clear and go to login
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

export default api;
