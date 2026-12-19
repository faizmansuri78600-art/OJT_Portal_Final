// Backend stores UTC timestamps (Date) and IST date-only strings ("YYYY-MM-DD"). Show everything in IST.
// Timestamps can arrive as ISO strings or as MongoDB Extended JSON ({ $date: "..." }).
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

function normalizeDate(value) {
  if (!value) return null;
  if (typeof value === "object" && value.$date) value = value.$date;
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
}

// "19/12/2026, 10:21:00 am"
export function formatTimestampIST(value) {
  const date = normalizeDate(value);
  if (!date) return "-";
  return date.toLocaleString("en-IN", { timeZone: "Asia/Kolkata" });
}

// Date-only string "2026-09-15" -> "15 Sep 2026"
export function formatDateOnly(value) {
  if (!value || typeof value !== "string") return "-";
  const [y, m, d] = value.slice(0, 10).split("-");
  if (!y || !m || !d) return "-";
  return `${d} ${MONTHS[Number(m) - 1]} ${y}`;
}

// Timestamp -> "15 Sep 2026" (in IST)
export function formatDateIST(value) {
  const date = normalizeDate(value);
  if (!date) return "-";
  return date.toLocaleDateString("en-IN", { timeZone: "Asia/Kolkata", day: "2-digit", month: "short", year: "numeric" });
}

// Today's date in IST as "YYYY-MM-DD" (en-CA formats as ISO). Use for <input type="date" min/max> and date rules.
export function todayIST() {
  return new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" });
}

// Hours as "96 / 120 hrs"
export function formatHours(approved, required) {
  return `${approved ?? 0} / ${required ?? 0} hrs`;
}
