// Backend list shape: { items, page, limit, total }. Some endpoints return a bare array.
export function idOf(item) {
  if (!item) return "";
  if (typeof item === "string" || typeof item === "number") return String(item);
  return String(item._id || item.id || "");
}

export const asItems = (data) => (Array.isArray(data) ? data : Array.isArray(data?.items) ? data.items : []);

export const totalOf = (data) => (typeof data?.total === "number" ? data.total : asItems(data).length);
