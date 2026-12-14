// OWNER: Sameer. Student attendance (rule R10, scenarios S24 to S28).
const { Attendance, AssignedOJT } = require("../models");
const ST = require("../constants/statuses");
const ApiError = require("../utils/ApiError");
const { todayIST } = require("../utils/dates");
const c = require("./activityCommon.service");

const EDITABLE = [ST.APPROVAL.PENDING, ST.APPROVAL.REJECTED];

async function createEntry(studentId, body) {
  const placement = await c.findMyPlacement(studentId);
  c.assertOngoing(placement); // S24
  const date = todayIST(); // S26: the client can never choose the date
  c.assertWithinPeriod(placement, date);

  const settings = await c.getSettings();
  c.validateHours(body.status, body.hoursLogged, settings.dailyMaxHours);
  if (body.status !== ST.ATT.ABSENT && !body.taskNote) throw ApiError.badRequest("Task note is required", "VALIDATION");

  const exists = await Attendance.exists({ assignedOjtId: placement._id, date });
  if (exists) throw ApiError.conflict("Attendance for today is already marked. Edit it instead.", "ALREADY_MARKED"); // S25

  c.assertHoursFit(await c.hoursSummary(placement), body.hoursLogged); // S27

  try {
    const doc = await Attendance.create({
      assignedOjtId: placement._id, date, status: body.status, hoursLogged: body.hoursLogged,
      approvalStatus: ST.APPROVAL.PENDING, approvedByCoordinatorId: null, rejectReason: null,
      taskNote: body.taskNote || "", addedByCompany: false,
    });
    return doc.toObject();
  } catch (e) {
    if (e.code === 11000) throw ApiError.conflict("Attendance for today is already marked.", "ALREADY_MARKED");
    throw e;
  }
}

async function updateEntry(studentId, id, body) {
  if (!c.isObjectId(id)) throw ApiError.notFound("Attendance entry not found");
  const entry = await Attendance.findById(id).lean();
  if (!entry) throw ApiError.notFound("Attendance entry not found");
  const placement = await AssignedOJT.findById(entry.assignedOjtId).lean();
  if (!placement || placement.studentId !== studentId) throw ApiError.forbidden(); // S38 style ownership check
  if (entry.addedByCompany) throw ApiError.forbidden("Entries added by the company cannot be edited");
  if (!EDITABLE.includes(entry.approvalStatus)) {
    throw ApiError.conflict("Only Pending or Rejected entries can be edited", "NOT_EDITABLE"); // S25
  }
  c.assertOngoing(placement);

  const settings = await c.getSettings();
  const status = body.status !== undefined ? body.status : entry.status;
  let hours = body.hoursLogged !== undefined ? body.hoursLogged : entry.hoursLogged;
  if (body.status === ST.ATT.ABSENT && body.hoursLogged === undefined) hours = 0;
  const taskNote = body.taskNote !== undefined ? body.taskNote : entry.taskNote;

  c.validateHours(status, hours, settings.dailyMaxHours);
  if (status !== ST.ATT.ABSENT && !taskNote) throw ApiError.badRequest("Task note is required", "VALIDATION");

  const counted = entry.approvalStatus === ST.APPROVAL.PENDING ? entry.hoursLogged : 0;
  c.assertHoursFit(await c.hoursSummary(placement, counted), hours);

  // S28: a corrected Rejected entry goes back to Pending
  const updated = await Attendance.findOneAndUpdate(
    { _id: entry._id, approvalStatus: { $in: EDITABLE } },
    { $set: { status, hoursLogged: hours, taskNote, approvalStatus: ST.APPROVAL.PENDING, rejectReason: null, approvedByCoordinatorId: null } },
    { new: true }
  ).lean();
  if (!updated) throw ApiError.conflict("The entry was reviewed just now. Reload and try again.", "ALREADY_REVIEWED");
  return updated;
}

async function listMine(studentId, query) {
  const placement = await c.findMyPlacement(studentId);
  if (!placement) return { placement: null, summary: null, items: [], pagination: c.pagination(query, 0) };

  const filter = { assignedOjtId: placement._id };
  if (query.approvalStatus) filter.approvalStatus = query.approvalStatus;
  if (query.from || query.to) filter.date = { ...(query.from && { $gte: query.from }), ...(query.to && { $lte: query.to }) };

  const limit = query.limit || 31;
  const page = query.page || 1;
  const [total, rows, summary, rejected] = await Promise.all([
    Attendance.countDocuments(filter),
    Attendance.find(filter).sort({ date: -1 }).skip((page - 1) * limit).limit(limit).lean(),
    c.hoursSummary(placement),
    Attendance.countDocuments({ assignedOjtId: placement._id, approvalStatus: ST.APPROVAL.REJECTED }),
  ]);
  const items = rows.map((r) => ({ ...r, canEdit: !r.addedByCompany && EDITABLE.includes(r.approvalStatus) }));
  return {
    placement: { id: placement._id, status: placement.status, startDate: placement.startDate, endDate: placement.endDate, requiredHours: summary.required },
    summary: { requiredHours: summary.required, approvedHours: summary.approved, pendingHours: summary.pending, remainingHours: Math.max(0, summary.remaining), percent: summary.percent, rejectedEntries: rejected },
    items,
    pagination: c.pagination({ page, limit }, total),
  };
}

module.exports = { createEntry, updateEntry, listMine };
