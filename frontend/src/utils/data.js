// Small helpers for backend data. The backend is not 100% uniform yet:
//  - shaped endpoints (student, coordinator, mentor lists) return `id`;
//  - endpoints that spread raw database documents (company applications / placements, diary, announcements) return `_id`;
//  - some lists are { items, page, limit, total }, some are plain arrays (announcements).
// Always read through these helpers; never assume.
export const idOf = (row) => row?.id ?? row?._id ?? null;
export const asItems = (data) => (Array.isArray(data) ? data : data?.items ?? []);
export const totalOf = (data) => (Array.isArray(data) ? data.length : data?.total ?? asItems(data).length);

// "/files/resumes/abc.pdf" (path returned by the API) -> { folder: "resumes", name: "abc.pdf" }
export function splitFilePath(apiPath) {
  const parts = String(apiPath || "").split("/").filter(Boolean);
  return parts.length >= 3 && parts[0] === "files" ? { folder: parts[1], name: parts.slice(2).join("/") } : null;
}
