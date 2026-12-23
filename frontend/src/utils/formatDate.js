
// Backend timestamps are stored in UTC.
// Display timestamps in Indian Standard Time (IST).

function normalizeDate(value) {
  if (!value) return null;

  // Handle MongoDB Extended JSON dates
  if (typeof value === "object" && value.$date) {
    value = value.$date;
  }

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return null;
  }

  return date;
}

// Get today's date in YYYY-MM-DD format using IST
export function todayIST() {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Kolkata",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date());
}

// Display date and time in IST
export function formatTimestampIST(value) {
  const date = normalizeDate(value);

  if (!date) return "-";
  return date.toLocaleString("en-IN", { timeZone: "Asia/Kolkata" });
}

// Display date-only values as DD Mon YYYY
export function formatDateOnly(value) {
  if (!value) return "-";

  const match = String(value).match(/^(\d{4})-(\d{2})-(\d{2})/);

  if (!match) return "-";

  const [, year, month, day] = match;

  const months = [
    "Jan", "Feb", "Mar", "Apr",
    "May", "Jun", "Jul", "Aug",
    "Sep", "Oct", "Nov", "Dec",
  ];

  const monthIndex = Number(month) - 1;

  if (monthIndex < 0 || monthIndex > 11) return "-";

  return `${day} ${months[monthIndex]} ${year}`;
}

// Display date in IST
export function formatDateIST(value) {
  const date = normalizeDate(value);

  if (!date) return "-";
  return date.toLocaleDateString("en-IN", { timeZone: "Asia/Kolkata", day: "2-digit", month: "short", year: "numeric" });
}

// Today's date in IST as "YYYY-MM-DD" (en-CA formats as ISO). Use for <input type="date" min/max> and date rules.
export function todayIST() {
  return new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" });
}

// Display approved hours out of required hours
export function formatHours(approvedHours, requiredHours) {
  const approved = Number(approvedHours);
  const required = Number(requiredHours);

  const validApproved = Number.isFinite(approvedHours !== null && approvedHours !== undefined && approvedHours !== "" ? approved : NaN);
  const validRequired = Number.isFinite(requiredHours !== null && requiredHours !== undefined && requiredHours !== "" ? required : NaN);

  const formatter = new Intl.NumberFormat("en-IN", {
    maximumFractionDigits: 2,
  });

  if (!validApproved && !validRequired) return "-";

  const approvedValue = validApproved ? formatter.format(approved) : "0";

  if (!validRequired) {
    return `${approvedValue} hrs`;
  }

  return `${approvedValue} / ${formatter.format(required)} hrs`;
}
