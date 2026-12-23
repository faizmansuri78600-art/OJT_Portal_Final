// OWNER: Sameer. Shared helpers for attendance, diary, final report and certificates.
const fs = require("fs");
const path = require("path");
const mongoose = require("mongoose");
const { Setting, AssignedOJT, Attendance, Student, Faculty } = require("../models");
const ST = require("../constants/statuses");
const ApiError = require("../utils/ApiError");
const logger = require("../utils/logger");
const { todayIST, addDays } = require("../utils/dates");
const { notify } = require("./notification.service");

const UPLOAD_ROOT = path.resolve(process.cwd(), "uploads");

// ---------------------------------------------------------------- settings
async function getSettings() {
  const s = await Setting.findById("global").lean();
  return {
    requiredHours: (s && s.requiredHours) || 120,
    dailyMaxHours: (s && s.dailyMaxHours) || 8,
  };
}

// ---------------------------------------------------------------- placements
// The student's current placement: an active one (Assigned/Ongoing) first, otherwise the newest one.
async function findMyPlacement(studentId) {
  const list = await AssignedOJT.find({ studentId }).sort({ _id: -1 }).lean();
  if (!list.length) return null;
  return list.find((p) => ST.ACTIVE_OJT.includes(p.status)) || list[0];
}

function assertOngoing(placement) {
  if (!placement) throw ApiError.notFound("No OJT placement found", "NO_PLACEMENT");
  if (placement.status === ST.OJT.ASSIGNED) {
    throw ApiError.conflict("The OJT has not started yet. The company must confirm joining first.", "OJT_NOT_STARTED");
  }
  if (placement.status !== ST.OJT.ONGOING) throw ApiError.conflict(`The OJT is ${placement.status}`, "OJT_NOT_ACTIVE");
}

function assertWithinPeriod(placement, date) {
  if (placement.startDate && date < placement.startDate) {
    throw ApiError.conflict("This date is before the OJT start date", "BEFORE_START");
  }
  if (placement.endDate && date > placement.endDate) {
    throw ApiError.conflict("The OJT period has ended. Ask the coordinator to extend the end date.", "AFTER_END");
  }
}

// ---------------------------------------------------------------- hours (R10)
async function getHours(placementId) {
  const rows = await Attendance.aggregate([
    { $match: { assignedOjtId: placementId, approvalStatus: { $in: [ST.APPROVAL.APPROVED, ST.APPROVAL.PENDING] } } },
    { $group: { _id: "$approvalStatus", hours: { $sum: "$hoursLogged" } } },
  ]);
  const pick = (s) => (rows.find((r) => r._id === s) || { hours: 0 }).hours;
  return { approved: pick(ST.APPROVAL.APPROVED), pending: pick(ST.APPROVAL.PENDING) };
}

// excludeHours = hours of the entry being edited (it is already counted as pending)
async function hoursSummary(placement, excludeHours = 0) {
  const settings = await getSettings();
  const required = placement.requiredHours || settings.requiredHours;
  const h = await getHours(placement._id);
  return {
    required,
    approved: h.approved,
    pending: h.pending,
    remaining: required - (h.approved + h.pending - excludeHours),
    percent: Math.min(100, Math.round((h.approved / required) * 100)),
  };
}

function validateHours(status, hours, dailyMax) {
  if (status === ST.ATT.ABSENT) {
    if (hours !== 0) throw ApiError.badRequest("Absent entries must have 0 hours", "HOURS_INVALID");
    return;
  }
  const max = status === ST.ATT.HALF_DAY ? Math.min(4, dailyMax) : dailyMax;
  if (hours < 0.5 || hours > max) {
    throw ApiError.badRequest(`${status} hours must be between 0.5 and ${max}`, "HOURS_INVALID");
  }
}

function assertHoursFit(summary, hours) {
  if (summary.remaining <= 0) {
    throw ApiError.conflict("Required hours are already completed. Upload your final report.", "HOURS_COMPLETE");
  }
  if (hours > summary.remaining) {
    throw ApiError.conflict(`Only ${summary.remaining} hour(s) are left (approved + pending hours cannot exceed ${summary.required}).`, "HOURS_EXCEEDED");
  }
}

// ---------------------------------------------------------------- weeks (R19)
// Weeks are calendar weeks (Monday to Sunday, IST). Week 1 is the week that contains startDate.
const DAY = 86400000;
const parseDay = (s) => new Date(s + "T00:00:00Z");

function mondayOf(dateStr) {
  const d = parseDay(dateStr);
  d.setUTCDate(d.getUTCDate() - ((d.getUTCDay() + 6) % 7));
  return d.toISOString().slice(0, 10);
}

function weekNumberOf(startDate, dateStr) {
  const diff = Math.round((parseDay(mondayOf(dateStr)) - parseDay(mondayOf(startDate))) / DAY);
  return Math.floor(diff / 7) + 1;
}

function weekRange(startDate, weekNumber) {
  const from = addDays(mondayOf(startDate), (weekNumber - 1) * 7);
  return { from, to: addDays(from, 6) };
}

// Deadline = Sunday 23:59:59 IST of that week
function diaryDeadline(startDate, weekNumber) {
  return new Date(weekRange(startDate, weekNumber).to + "T23:59:59+05:30");
}

function currentWeekNumber(startDate) {
  return Math.max(1, weekNumberOf(startDate, todayIST()));
}

// ---------------------------------------------------------------- misc
function isObjectId(id) {
  return typeof id === "string" && /^[0-9a-fA-F]{24}$/.test(id) && mongoose.isValidObjectId(id);
}

function safeUnlink(relPath) {
  if (!relPath) return;
  const abs = path.resolve(process.cwd(), relPath);
  if (!abs.startsWith(UPLOAD_ROOT + path.sep)) return;
  try {
    fs.unlinkSync(abs); // synchronous on purpose: the file is gone before the response is sent
  } catch (e) {
    /* already removed */
  }
}

// Best effort: a failed notification must never undo a finished action.
async function safeNotify(userId, payload) {
  try {
    if (userId) await notify(userId, payload);
  } catch (e) {
    logger.warn("notify failed:", e.message);
  }
}

async function notifyStudent(studentId, payload) {
  const s = await Student.findById(studentId).select("userId").lean();
  await safeNotify(s && s.userId, payload);
}

async function notifyMentor(placement, payload) {
  const f = await Faculty.findById(placement.facultyId).select("userId").lean();
  await safeNotify(f && f.userId, payload);
}

function pagination(query, total) {
  const page = query.page || 1;
  const limit = query.limit || 20;
  return { page, limit, total, pages: Math.max(1, Math.ceil(total / limit)) };
}

module.exports = {
  getSettings, findMyPlacement, assertOngoing, assertWithinPeriod, getHours, hoursSummary, validateHours, assertHoursFit,
  mondayOf, weekNumberOf, weekRange, diaryDeadline, currentWeekNumber, isObjectId, safeUnlink, safeNotify, notifyStudent,
  notifyMentor, pagination, UPLOAD_ROOT,
};
