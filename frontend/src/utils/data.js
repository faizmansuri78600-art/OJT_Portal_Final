
export function idOf(item) {
  if (!item) return "";

  if (typeof item === "string" || typeof item === "number") {
    return String(item);
  }

  return String(item._id || item.id || "");
}
