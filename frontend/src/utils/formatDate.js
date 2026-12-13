// Backend stores UTC timestamps (Date) and IST date-only strings ("YYYY-MM-DD"). Show everything in IST.
export function formatTimestampIST(value) {
  if (!value) return "-";
  return new Date(value).toLocaleString("en-IN", { timeZone: "Asia/Kolkata" });
}
export function formatDateOnly(value) {
  if (!value) return "-";
  const [y, m, d] = value.split("-");
  return `${d}/${m}/${y}`;
}
export function formatDateIST(value) {
  if (!value) return "-";
  return new Date(value).toLocaleDateString("en-IN", { timeZone: "Asia/Kolkata", day: "2-digit", month: "short", year: "numeric" });
}
