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


// Today's date in IST as "YYYY-MM-DD" (same shape the backend stores for date-only fields).
export function todayIST() {
  return new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" });
}

// "40 / 120 h" (approved of required hours).
export function formatHours(done, required) {
  const d = Number.isFinite(Number(done)) ? Number(done) : 0;
  return required ? `${d} / ${required} h` : `${d} h`;
}
