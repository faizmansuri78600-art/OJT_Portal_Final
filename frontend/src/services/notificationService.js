import api, { unwrap } from "./api.js";

// OWNER: Junaid
// One function per API call. Pages import from here and NEVER call axios/fetch directly.
// Every function returns the "data" part of { success, data, message, code }. Errors are thrown: use getErrorMessage(err).

// GET /notifications  ({ items, page, limit, total } newest first)
export const listNotifications = (params) => api.get("/notifications", { params }).then(unwrap);

// PATCH /notifications/:id/read
export const markNotificationRead = (id) => api.patch(`/notifications/${id}/read`).then(unwrap);

// PATCH /notifications/read-all
export const markAllNotificationsRead = () => api.patch("/notifications/read-all").then(unwrap);
