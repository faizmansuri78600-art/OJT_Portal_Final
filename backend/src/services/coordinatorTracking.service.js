const mongoose = require("mongoose");
const ST = require("../constants/statuses");

const model = (name) => mongoose.model(name);

// Fields of terminationRequest are written by the Company module (Hafsa), so they may not be in the
// mongoose schema. strictQuery:false lets us filter on them, and .lean() returns them as stored.
const find = (filter) => model("AssignedOJT").find(filter).setOptions({ strictQuery: false });
const count = (filter) => model("AssignedOJT").countDocuments(filter).setOptions({ strictQuery: false });

// Adds student, company, mentor, approved hours and last diary to a list of placements.
async function buildRows(placements) {
  const ids = placements.map((p) => p._id);
  const [students, companies, faculties, hours, diaries] = await Promise.all([
    model("Student").find({ _id: { $in: placements.map((p) => p.studentId) } }).lean(),
    model("Company").find({ _id: { $in: placements.map((p) => p.companyId) } }).select("companyName").lean(),
    model("Faculty").find({ _id: { $in: placements.map((p) => p.facultyId) } }).select("name").lean(),
    model("Attendance").aggregate([
      { $match: { assignedOjtId: { $in: ids }, approvalStatus: ST.APPROVAL.APPROVED } },
      { $group: { _id: "$assignedOjtId", hours: { $sum: "$hoursLogged" } } },
    ]),
    model("WeeklyReport").find({ assignedOjtId: { $in: ids } }).select("assignedOjtId weekNumber status submittedOn").lean(),
  ]);

  const studentById = new Map(students.map((s) => [s._id, s]));
  const companyById = new Map(companies.map((c) => [c._id, c]));
  const facultyById = new Map(faculties.map((f) => [f._id, f]));
  const hoursById = new Map(hours.map((h) => [h._id, h.hours]));
  const lastDiaryById = new Map();
  diaries.forEach((d) => {
    const current = lastDiaryById.get(d.assignedOjtId);
    if (!current || d.weekNumber > current.weekNumber) lastDiaryById.set(d.assignedOjtId, d);
  });

  return placements.map((p) => {
    const s = studentById.get(p.studentId);
    const c = companyById.get(p.companyId);
    const f = facultyById.get(p.facultyId);
    const d = lastDiaryById.get(p._id);
    const request = p.terminationRequest || null;
    return {
      id: p._id,
      status: p.status,
      student: s ? { id: s._id, name: s.name, rollNumber: s.rollNumber, department: s.department } : null,
      company: c ? { id: c._id, companyName: c.companyName } : null,
      mentor: f ? { id: f._id, name: f.name } : null,
      startDate: p.startDate || null,
      endDate: p.endDate || null,
      requiredHours: p.requiredHours,
      approvedHours: hoursById.get(p._id) || 0,
      lastDiary: d ? { weekNumber: d.weekNumber, status: d.status, submittedOn: d.submittedOn } : null,
      terminateReason: p.terminateReason || null,
      terminationRequestStatus: request ? request.status : null,
      _request: request,
    };
  });
}

// GET /coordinator/ojt  - tracking list with filters (department, company, mentor, status)
async function listOjt({ department, companyId, facultyId, status, page = 1, limit = 20 } = {}) {
  const filter = {};
  if (status) filter.status = status;
  if (companyId) filter.companyId = companyId;
  if (facultyId) filter.facultyId = facultyId;
  if (department) {
    const ids = await model("Student").find({ department }).distinct("_id");
    filter.studentId = { $in: ids };
  }

  const [total, placements] = await Promise.all([
    count(filter),
    find(filter)
      .sort({ _id: 1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .lean(),
  ]);

  const rows = await buildRows(placements);
  const items = rows.map(({ _request, ...row }) => row);
  return { items, page, limit, total };
}

// GET /coordinator/termination-requests - requests that companies sent (stored on the placement).
async function listTerminationRequests({ status, page = 1, limit = 20 } = {}) {
  const filter = status
    ? { "terminationRequest.status": status }
    : { "terminationRequest.status": { $exists: true } };

  const [total, placements] = await Promise.all([
    count(filter),
    find(filter)
      .sort({ "terminationRequest.requestedOn": -1, _id: 1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .lean(),
  ]);

  const rows = await buildRows(placements);
  const items = rows.map((row) => ({
    ojtId: row.id,
    placementStatus: row.status,
    requestStatus: row._request.status,
    reason: row._request.reason,
    requestedOn: row._request.requestedOn || null,
    student: row.student,
    company: row.company,
    mentor: row.mentor,
    startDate: row.startDate,
    endDate: row.endDate,
    requiredHours: row.requiredHours,
    approvedHours: row.approvedHours,
  }));
  return { items, page, limit, total };
}

module.exports = { listOjt, listTerminationRequests };
