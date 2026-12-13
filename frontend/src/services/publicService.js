import api from "./api.js";

// Public website (no token). One function per endpoint P1 to P8.
const data = (r) => r.data.data;

export const getSite = () => api.get("/public/site").then(data);
export const getPage = (pageKey) => api.get(`/public/pages/${pageKey}`).then(data);
export const getNews = (params) => api.get("/public/news", { params }).then(data);
export const getNewsItem = (id) => api.get(`/public/news/${id}`).then(data);
export const getFaqs = (params) => api.get("/public/faqs", { params }).then(data);
export const getSuccessStories = () => api.get("/public/success-stories").then(data);
export const getPartners = () => api.get("/public/partners").then(data);
export const sendContact = (payload) => api.post("/public/contact", payload).then(data);
