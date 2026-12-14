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
  return new Date(value).toLocaleString("en-IN", {
    timeZone: "Asia/Kolkata", day: "2-digit", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit",
  });
}

// "YYYY-MM-DD" of today in IST (for date inputs and min/max checks)
export const todayIST = () => new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" });

// 96 / 120 hrs
export const formatHours = (done, total) => `${done ?? 0} / ${total ?? 0} hrs`;
