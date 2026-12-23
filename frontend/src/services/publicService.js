import api, { unwrap } from "./api.js";

// OWNER: Junaid
// One function per API call. Pages import from here and NEVER call axios/fetch directly.
// Every function returns the "data" part of { success, data, message, code }. Errors are thrown: use getErrorMessage(err).

// GET /public/site  (P1 allow-listed site settings)
export const getSite = () => api.get("/public/site").then(unwrap);

// GET /public/pages/:pageKey  (P2 home | about | contact, published sections only)
export const getPage = (pageKey) => api.get(`/public/pages/${pageKey}`).then(unwrap);

// GET /public/news  (P3 category, page, limit)
export const listPublicNews = (params) => api.get("/public/news", { params }).then(unwrap);

// GET /public/news/:id  (P4 404 for Draft/Archived/expired)
export const getPublicNews = (id) => api.get(`/public/news/${id}`).then(unwrap);

// GET /public/faqs  (P5)
export const listPublicFaqs = () => api.get("/public/faqs").then(unwrap);

// GET /public/success-stories  (P6)
export const listPublicStories = () => api.get("/public/success-stories").then(unwrap);

// GET /public/partners  (P7)
export const listPublicPartners = () => api.get("/public/partners").then(unwrap);

// POST /public/contact  (P8 { name, email, phone?, subject, message, website(honeypot, keep empty) })
export const sendContactMessage = (body) => api.post("/public/contact", body).then(unwrap);

// Compatibility names: the first website pages (Home, Contact) were written with these older names.
// New code should use the names above (listPublicNews, listPublicPartners, sendContactMessage).
export const getNews = listPublicNews;
export const getPartners = listPublicPartners;
export const sendContact = sendContactMessage;
