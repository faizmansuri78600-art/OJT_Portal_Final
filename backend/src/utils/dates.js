// Date-only fields are stored as "YYYY-MM-DD" strings in IST. Timestamps are real Date values.
const IST_OFFSET_MIN = 330;

function todayIST(now = new Date()) {
  const ist = new Date(now.getTime() + IST_OFFSET_MIN * 60000);
  return ist.toISOString().slice(0, 10);
}

function isValidDateString(s) {
  return /^\d{4}-\d{2}-\d{2}$/.test(s) && !Number.isNaN(Date.parse(s));
}

function addDays(dateStr, days) {
  const d = new Date(dateStr + "T00:00:00Z");
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

module.exports = { todayIST, isValidDateString, addDays };
