// OWNER: Sameer. Company side of attendance: review pending entries and add missed entries.
const { Attendance, AssignedOJT, Student } = require("../models");
const ST = require("../constants/statuses");
const ApiError = require("../utils/ApiError");
const { todayIST } = require("../utils/dates");
const c = require("./activityCommon.service");

// ctx = { profileId (companycoordinators id), companyId } taken from authenticate, never from the client
async function companyPlacements(companyId) {
  return AssignedOJT.find({ companyId }).select("_id studentId startDate endDate status requiredHours").lean();
}

async function listEntries(ctx, query) {
  const placements = await companyPlacements(ctx.companyId);
  let ids = placements.map((p) => p._id);
  if (query.studentId) ids = placements.filter((p) => p.studentId === query.studentId).map((p) => p._id);
  if (query.ojtId) {
    if (!placements.some((p) => p._id === query.ojtId)) throw ApiError.forbidden();
    ids = ids.filter((id) => id === query.ojtId);
  }

  const filter = { assignedOjtId: { $in: ids }, approvalStatus: query.approvalStatus || ST.APPROVAL.PENDING };
  if (query.from || query.to) filter.date = { ...(query.from && { $gte: query.from }), ...(query.to && { $lte: query.to }) };

  const limit = query.limit || 100;
  const page = query.page || 1;
  const [total, rows] = await Promise.all([
    Attendance.countDocuments(filter),
    Attendance.find(filter).sort({ assignedOjtId: 1, date: 1 }).skip((page - 1) * limit).limit(limit).lean(),
  ]);

  const byPlacement = new Map(placements.map((p) => [p._id, p]));
  const students = await Student.find({ _id: { $in: [...new Set(rows.map((r) => byPlacement.get(r.assignedOjtId).studentId))] } })
    .select("name rollNumber department").lean();
  const studentMap = new Map(students.map((s) => [s._id, s]));

  const groups = [];
  for (const r of rows) {
    const p = byPlacement.get(r.assignedOjtId);
    let g = groups.find((x) => x.placementId === p._id);
    if (!g) {
      const s = studentMap.get(p.studentId) || {};
      g = { placementId: p._id, studentId: p.studentId, studentName: s.name || null, rollNumber: s.rollNumber || null, entries: [] };
      groups.push(g);
    }
    g.entries.push(r);
  }
  return { groups, count: rows.length, pagination: c.pagination({ page, limit }, total) };
}

async function review(ctx, id, body) {
  if (!c.isObjectId(id)) throw ApiError.notFound("Attendance entry not found");
  const entry = await Attendance.findById(id).lean();
  if (!entry) throw ApiError.notFound("Attendance entry not found");
  const placement = await AssignedOJT.findById(entry.assignedOjtId).lean();
  if (!placement || placement.companyId !== ctx.companyId) throw ApiError.forbidden();
  if (entry.approvalStatus !== ST.APPROVAL.PENDING) throw ApiError.conflict("This entry is already processed", "ALREADY_PROCESSED");

  const approve = body.action === "approve";
  const set = approve
    ? { approvalStatus: ST.APPROVAL.APPROVED, approvedByCoordinatorId: ctx.profileId, rejectReason: null }
    : { approvalStatus: ST.APPROVAL.REJECTED, approvedByCoordinatorId: ctx.profileId, rejectReason: body.reason }; // R12: reason required

  const updated = await Attendance.findOneAndUpdate(
    { _id: entry._id, approvalStatus: ST.APPROVAL.PENDING }, { $set: set }, { new: true }
  ).lean();
  if (!updated) throw ApiError.conflict("This entry is already processed", "ALREADY_PROCESSED");

  if (!approve) {
    await c.notifyStudent(placement.studentId, {
      type: "AttendanceRejected", message: `Attendance of ${entry.date} was rejected: ${body.reason}`, link: "/student/attendance",
    });
  }
  return updated;
}

// The company adds an entry the student missed. It is approved at once and marked addedByCompany.
async function addMissed(ctx, body) {
  const placement = await AssignedOJT.findById(body.ojtId).lean();
  if (!placement) throw ApiError.notFound("Placement not found");
  if (placement.companyId !== ctx.companyId) throw ApiError.forbidden();
  c.assertOngoing({ ...placement, status: placement.status }); // only Ongoing placements

  if (body.date > todayIST()) throw ApiError.badRequest("Date cannot be in the future", "FUTURE_DATE"); // S26
  c.assertWithinPeriod(placement, body.date);

  const settings = await c.getSettings();
  c.validateHours(body.status, body.hoursLogged, settings.dailyMaxHours);

  if (await Attendance.exists({ assignedOjtId: placement._id, date: body.date })) {
    throw ApiError.conflict("An entry already exists for this date", "ALREADY_MARKED"); // S25
  }
  c.assertHoursFit(await c.hoursSummary(placement), body.hoursLogged); // S27

  let doc;
  try {
    doc = await Attendance.create({
      assignedOjtId: placement._id, date: body.date, status: body.status, hoursLogged: body.hoursLogged,
      approvalStatus: ST.APPROVAL.APPROVED, approvedByCoordinatorId: ctx.profileId, rejectReason: null,
      taskNote: body.taskNote, addedByCompany: true,
    });
  } catch (e) {
    if (e.code === 11000) throw ApiError.conflict("An entry already exists for this date", "ALREADY_MARKED");
    throw e;
  }
  await c.notifyStudent(placement.studentId, {
    type: "AttendanceAdded", message: `The company added your attendance for ${body.date}.`, link: "/student/attendance",
  });
  return doc.toObject();
}

module.exports = { listEntries, review, addMissed };
