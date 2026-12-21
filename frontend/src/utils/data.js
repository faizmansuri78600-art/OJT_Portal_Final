// Backend list shape: { items, page, limit, total }. Some endpoints return a bare array.
export function idOf(item) {
  if (!item) return "";
  if (typeof item === "string" || typeof item === "number") return String(item);
  return String(item._id || item.id || "");
}

// API lists arrive either as a plain array or as { items: [...] }. Always return an array.
export function asItems(data) {
  if (Array.isArray(data)) return data;
  if (data && Array.isArray(data.items)) return data.items;
  return [];
}

// Total number of records of a list response: { total } from the API, else the length of the items.
export function totalOf(data) {
  if (data && typeof data.total === "number") return data.total;
  return asItems(data).length;
}
