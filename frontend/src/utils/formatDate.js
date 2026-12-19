// // Backend stores UTC timestamps (Date) and IST date-only strings ("YYYY-MM-DD"). Show everything in IST.
// export function formatTimestampIST(value) {
//   if (!value) return "-";
//   return new Date(value).toLocaleString("en-IN", { timeZone: "Asia/Kolkata" });
// }
// export function formatDateOnly(value) {
//   if (!value) return "-";
//   const [y, m, d] = value.split("-");
//   return `${d}/${m}/${y}`;
// }
// export function formatDateIST(value) {
//   if (!value) return "-";
//   return new Date(value).toLocaleDateString("en-IN", { timeZone: "Asia/Kolkata", day: "2-digit", month: "short", year: "numeric" });
// }



// Backend timestamps are stored in UTC. Display dates in IST.

// Backend timestamps can be strings or MongoDB Extended JSON dates.
function normalizeDate(value) {
  if (!value) return null;

  // Handle MongoDB Extended JSON: { $date: "..." }
  if (typeof value === "object" && value.$date) {
    value = value.$date;
  }

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return null;

  return date;
}

export function formatTimestampIST(value) {
  const date = normalizeDate(value);
  if (!date) return "-";

  return date.toLocaleString("en-IN", {
    timeZone: "Asia/Kolkata",
  });
}
// Backend stores UTC timestamps (Date) and IST date-only strings ("YYYY-MM-DD"). Show everything in IST as "15 Sep 2026".
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

export function formatDateOnly(value) {
  if (!value || typeof value !== "string") return "-";
  const [y, m, d] = value.slice(0, 10).split("-");
  if (!y || !m || !d) return "-";
  return `${d} ${MONTHS[Number(m) - 1]} ${y}`;
}

export function formatTimestampIST(value) {
  if (!value) return "-";

  const match = String(value).match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!match) return "-";

  return `${match[3]}/${match[2]}/${match[1]}`;
}

export function formatDateIST(value) {
  const date = normalizeDate(value);
  if (!date) return "-";

  return date.toLocaleDateString("en-IN", {
    timeZone: "Asia/Kolkata",
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

