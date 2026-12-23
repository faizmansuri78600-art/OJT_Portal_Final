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

export function asItems(data) {
  if (Array.isArray(data)) {
    return data;
  }

  if (Array.isArray(data?.data)) {
    return data.data;
  }

  if (Array.isArray(data?.items)) {
    return data.items;
  }

  if (Array.isArray(data?.notifications)) {
    return data.notifications;
  }

  return [];
}

export function totalOf(data) {
  if (typeof data === "number") {
    return data;
  }

  if (typeof data?.total === "number") {
    return data.total;
  }

  if (typeof data?.totalCount === "number") {
    return data.totalCount;
  }

  if (typeof data?.count === "number") {
    return data.count;
  }

  if (typeof data?.data?.total === "number") {
    return data.data.total;
  }

  if (typeof data?.data?.totalCount === "number") {
    return data.data.totalCount;
  }

  if (typeof data?.data?.count === "number") {
    return data.data.count;
  }

  return asItems(data).length;
}
