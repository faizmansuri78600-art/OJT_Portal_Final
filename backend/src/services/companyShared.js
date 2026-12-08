// Small helpers shared by the Step 4 services (placements + evaluation).
const Company = require("../models/Company");
const AssignedOJT = require("../models/AssignedOJT");
const Attendance = require("../models/Attendance");
const Settings = require("../models/Settings");
const CollegeCoordinator = require("../models/CollegeCoordinator");
const notifyModule = require("./notification.service");
const { httpError } = require("./companyProfile.service"); // from Step 1

const notify = notifyModule.notify || notifyModule;

const IST_OFFSET_MS = 5.5 * 60 * 60 * 1000;
const dayIST = (plusDays = 0) =>
  new Date(Date.now() + IST_OFFSET_MS + plusDays * 86400000).toISOString().slice(0, 10);

function isRealDate(s) {
  if (typeof s !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(s)) return false;
  const d = new Date(`${s}T00:00:00Z`);
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === s;
}

// R7: a company that is not Approved gets 403 on every write.
async function requireApproved(companyId) {
  if (!companyId) throw httpError(403, "NO_COMPANY", "No company linked to this account");
  const company = await Company.findById(companyId).select("approvalStatus").lean();
  if (!company || company.approvalStatus !== "Approved") {
    throw httpError(403, "COMPANY_NOT_APPROVED", "Your company is not approved to perform this action");
  }
}

// Ownership: 404 (not 403) so another company cannot learn that the id exists.
async function ownPlacement(companyId, id) {
  if (!companyId) throw httpError(403, "NO_COMPANY", "No company linked to this account");
  const placement = await AssignedOJT.findOne({ _id: id, companyId }).lean();
  if (!placement) throw httpError(404, "OJT_NOT_FOUND", "Placement not found");
  return placement;
}

// Only Approved attendance counts (D6).
async function approvedHoursFor(ids) {
  if (!ids.length) return new Map();
  const rows = await Attendance.aggregate([
    { $match: { assignedOjtId: { $in: ids }, approvalStatus: "Approved" } },
    { $group: { _id: "$assignedOjtId", hours: { $sum: "$hoursLogged" } } },
  ]);
  return new Map(rows.map((r) => [r._id, r.hours]));
}

async function requiredHoursOf(placement) {
  if (placement.requiredHours) return placement.requiredHours;
  const settings = await Settings.findById("global").lean();
  return settings?.requiredHours || 120;
}

// ONE place to adjust if notify() in notification.service.js has a different signature.
async function sendNotification(userId, message, link) {
  if (!userId) return;
  await notify(userId, message, { type: "ojt", link });
}

async function notifyCoordinators(message, link = "/coordinator/tracking") {
  const coordinators = await CollegeCoordinator.find({}).select("userId").lean();
  await Promise.all(coordinators.map((c) => sendNotification(c.userId, message, link)));
}

module.exports = {
  dayIST,
  isRealDate,
  requireApproved,
  ownPlacement,
  approvedHoursFor,
  requiredHoursOf,
  sendNotification,
  notifyCoordinators,
};
