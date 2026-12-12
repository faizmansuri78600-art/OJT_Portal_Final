const mongoose = require("mongoose");
const ApiError = require("../utils/ApiError");
const ST = require("../constants/statuses");

const model = (name) => mongoose.model(name);
const DEFAULT_PASS_MARK = 40;
const MAX_EXPORT_ROWS = 5000;

// Strict calendar check: "2026-02-31" must be rejected (Date.parse alone would accept it).
function isRealDate(s) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(s)) return false;
  const d = new Date(s + "T00:00:00Z");
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === s;
}

// Counts rows by a key and returns [{ ...label, count }] sorted by count (high first), then name.
function countBy(rows, idOf, labelOf) {
  const map = new Map();
  for (const row of rows) {
    const id = idOf(row);
    const entry = map.get(id) || { ...labelOf(row), count: 0 };
    entry.count += 1;
    map.set(id, entry);
  }
  return [...map.values()].sort((a, b) => b.count - a.count || String(a.name || a.department || a.companyName).localeCompare(String(b.name || b.department || b.companyName)));
}

// Builds the consolidated report: one row per placement + a summary over all matching rows.
// Filters: department, companyId, facultyId, status, from, to (placement startDate, inclusive).
async function buildReport({ department, companyId, facultyId, status, from, to } = {}, { forExport = false } = {}) {
  if (from && !isRealDate(from)) throw ApiError.badRequest("from is not a real calendar date", "VALIDATION");
  if (to && !isRealDate(to)) throw ApiError.badRequest("to is not a real calendar date", "VALIDATION");
  if (from && to && from > to) throw ApiError.badRequest("from must not be later than to", "VALIDATION");

  const filter = {};
  if (status) filter.status = status;
  if (companyId) filter.companyId = companyId;
  if (facultyId) filter.facultyId = facultyId;
  if (from || to) {
    filter.startDate = {};
    if (from) filter.startDate.$gte = from;
    if (to) filter.startDate.$lte = to;
  }
  if (department) {
    filter.studentId = { $in: await model("Student").find({ department }).distinct("_id") };
  }

  const [settings, placements] = await Promise.all([
    model("Setting").findById("global").lean(),
    model("AssignedOJT").find(filter).sort({ _id: 1 }).lean(),
  ]);
  const passMark = settings && typeof settings.passMark === "number" ? settings.passMark : DEFAULT_PASS_MARK;

  if (forExport && placements.length > MAX_EXPORT_ROWS) {
    throw ApiError.badRequest(
      "Too many rows to export (" + placements.length + "). Narrow the filters to at most " + MAX_EXPORT_ROWS + " rows.",
      "TOO_MANY_ROWS"
    );
  }

  const ids = placements.map((p) => p._id);
  const [students, companies, faculties, evaluations, certificates, hours] = await Promise.all([
    model("Student").find({ _id: { $in: placements.map((p) => p.studentId) } }).lean(),
    model("Company").find({ _id: { $in: placements.map((p) => p.companyId) } }).select("companyName").lean(),
    model("Faculty").find({ _id: { $in: placements.map((p) => p.facultyId) } }).select("name").lean(),
    model("Evaluation").find({ assignedOjtId: { $in: ids } }).lean(),
    model("Certificate").find({ assignedOjtId: { $in: ids }, status: ST.CERT.ISSUED }).select("assignedOjtId").lean(),
    model("Attendance").aggregate([
      { $match: { assignedOjtId: { $in: ids }, approvalStatus: ST.APPROVAL.APPROVED } },
      { $group: { _id: "$assignedOjtId", hours: { $sum: "$hoursLogged" } } },
    ]),
  ]);

  const studentById = new Map(students.map((s) => [s._id, s]));
  const companyById = new Map(companies.map((c) => [c._id, c]));
  const facultyById = new Map(faculties.map((f) => [f._id, f]));
  const evalByOjt = new Map(evaluations.map((e) => [e.assignedOjtId, e]));
  const certByOjt = new Map(certificates.map((c) => [c.assignedOjtId, c._id]));
  const hoursByOjt = new Map(hours.map((h) => [h._id, h.hours]));

  const rows = placements.map((p) => {
    const s = studentById.get(p.studentId);
    const c = companyById.get(p.companyId);
    const f = facultyById.get(p.facultyId);
    const e = evalByOjt.get(p._id);
    const finalized = e && e.resultStatus === ST.RESULT.FINALIZED && typeof e.totalMarks === "number";
    return {
      ojtId: p._id,
      studentId: p.studentId,
      studentName: s ? s.name : null,
      rollNumber: s ? s.rollNumber : null,
      department: s ? s.department : null,
      companyId: p.companyId,
      companyName: c ? c.companyName : null,
      facultyId: p.facultyId,
      mentorName: f ? f.name : null,
      status: p.status,
      startDate: p.startDate || null,
      endDate: p.endDate || null,
      requiredHours: p.requiredHours,
      approvedHours: hoursByOjt.get(p._id) || 0,
      resultStatus: e ? e.resultStatus : null,
      totalMarks: finalized ? e.totalMarks : null,
      result: finalized ? (e.totalMarks >= passMark ? "Pass" : "Fail") : null,
      certificateId: certByOjt.get(p._id) || null,
    };
  });

  const finalizedRows = rows.filter((r) => r.totalMarks !== null);
  const byStatus = {};
  Object.values(ST.OJT).forEach((v) => (byStatus[v] = 0));
  rows.forEach((r) => (byStatus[r.status] = (byStatus[r.status] || 0) + 1));

  const summary = {
    totalPlacements: rows.length,
    byStatus,
    byDepartment: countBy(rows, (r) => r.department, (r) => ({ department: r.department })),
    byCompany: countBy(rows, (r) => r.companyId, (r) => ({ id: r.companyId, companyName: r.companyName })),
    byMentor: countBy(rows, (r) => r.facultyId, (r) => ({ id: r.facultyId, name: r.mentorName })),
    totalApprovedHours: rows.reduce((sum, r) => sum + r.approvedHours, 0),
    certificatesIssued: rows.filter((r) => r.certificateId).length,
    results: {
      passMark,
      finalized: finalizedRows.length,
      passed: finalizedRows.filter((r) => r.result === "Pass").length,
      failed: finalizedRows.filter((r) => r.result === "Fail").length,
      averageMarks: finalizedRows.length
        ? Math.round((finalizedRows.reduce((sum, r) => sum + r.totalMarks, 0) / finalizedRows.length) * 100) / 100
        : null,
    },
  };

  return { rows, summary };
}

module.exports = { buildReport, isRealDate, MAX_EXPORT_ROWS };
