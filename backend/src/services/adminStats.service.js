// Admin dashboard, analytics, reports and CSV export: read-only aggregations.
const models = require("../models");
const ST = require("../constants/statuses");
const { ROLES } = require("../constants/roles");
const { toCsv } = require("../utils/reportExport");
const { auditLog } = require("../utils/auditLog");

const { User, Student, Company, OJTOpportunity, Application, AssignedOJT, Attendance, Evaluation, Certificate, Faculty, AuditLog } = models;
const PLACED = [ST.OJT.ASSIGNED, ST.OJT.ONGOING, ST.OJT.COMPLETED];
const EXPORT_LIMIT = 50000;

async function countBy(Model, field, match = {}) {
  const rows = await Model.aggregate([{ $match: match }, { $group: { _id: `$${field}`, n: { $sum: 1 } } }]);
  return Object.fromEntries(rows.map((r) => [String(r._id), r.n]));
}
const withZeros = (counts, keys) => Object.fromEntries(keys.map((k) => [k, counts[k] || 0]));

async function dashboard() {
  const [roles, users, pendingStudents, pendingCompanies, openOpportunities, applications, placements, certificates, resultsReady, lastAudit] =
    await Promise.all([
      countBy(User, "role", { status: { $ne: ST.USER.SUSPENDED } }),
      User.countDocuments({}),
      Student.countDocuments({ verificationStatus: ST.STUDENT.PENDING }),
      Company.countDocuments({ approvalStatus: ST.COMPANY.PENDING }),
      OJTOpportunity.countDocuments({ status: ST.OPP.OPEN }),
      Application.countDocuments({}),
      countBy(AssignedOJT, "status"),
      Certificate.countDocuments({ status: ST.CERT.ISSUED }),
      Evaluation.countDocuments({ resultStatus: ST.RESULT.READY }),
      AuditLog.find({}).sort({ at: -1 }).limit(10).select("action entity entityId actorUserId at").lean(),
    ]);
  return {
    users: { total: users, byRole: withZeros(roles, Object.values(ROLES)) },
    pendingStudents, pendingCompanies, openOpportunities, applications,
    placements: withZeros(placements, Object.values(ST.OJT)),
    certificatesIssued: certificates, resultsReady,
    recentActivity: lastAudit.map((a) => ({ id: a._id, action: a.action, entity: a.entity, entityId: a.entityId, actorUserId: a.actorUserId, at: a.at })),
  };
}

const isCompleted = { $sum: { $cond: [{ $eq: ["$status", ST.OJT.COMPLETED] }, 1, 0] } };

async function analytics() {
  const [students, companies, opportunities, applications, placements, certificates, studentsByDept, placedByDept, placedByCompany, appsByCompany, companyDocs] =
    await Promise.all([
      Student.countDocuments({}),
      Company.countDocuments({ approvalStatus: ST.COMPANY.APPROVED }),
      OJTOpportunity.countDocuments({}),
      Application.countDocuments({}),
      AssignedOJT.countDocuments({ status: { $in: PLACED } }),
      Certificate.countDocuments({ status: ST.CERT.ISSUED }),
      Student.aggregate([{ $group: { _id: "$department", students: { $sum: 1 } } }]),
      AssignedOJT.aggregate([
        { $match: { status: { $in: PLACED } } },
        { $lookup: { from: "students", localField: "studentId", foreignField: "_id", as: "s" } },
        { $unwind: "$s" },
        { $group: { _id: "$s.department", placements: { $sum: 1 }, completed: isCompleted } },
      ]),
      AssignedOJT.aggregate([{ $match: { status: { $in: PLACED } } }, { $group: { _id: "$companyId", placements: { $sum: 1 }, completed: isCompleted } }]),
      Application.aggregate([
        { $lookup: { from: "ojtopportunities", localField: "opportunityId", foreignField: "_id", as: "o" } },
        { $unwind: "$o" },
        { $group: { _id: "$o.companyId", applications: { $sum: 1 } } },
      ]),
      Company.find({}).select("companyName").lean(),
    ]);

  const dept = new Map();
  const slot = (k) => {
    const key = k || "Not set";
    if (!dept.has(key)) dept.set(key, { department: key, students: 0, placements: 0, completed: 0 });
    return dept.get(key);
  };
  studentsByDept.forEach((r) => { slot(r._id).students = r.students; });
  placedByDept.forEach((r) => { Object.assign(slot(r._id), { placements: r.placements, completed: r.completed }); });

  const names = new Map(companyDocs.map((c) => [c._id, c.companyName]));
  const comp = new Map();
  const cslot = (id) => {
    if (!comp.has(id)) comp.set(id, { companyId: id, companyName: names.get(id) || id, applications: 0, placements: 0, completed: 0 });
    return comp.get(id);
  };
  appsByCompany.forEach((r) => { cslot(r._id).applications = r.applications; });
  placedByCompany.forEach((r) => { Object.assign(cslot(r._id), { placements: r.placements, completed: r.completed }); });

  return {
    totals: { students, approvedCompanies: companies, opportunities, applications, placements, certificatesIssued: certificates },
    placementToApplicationRatio: applications ? Math.round((placements / applications) * 1000) / 1000 : 0,
    departmentWise: [...dept.values()].sort((a, b) => a.department.localeCompare(b.department)),
    companyWise: [...comp.values()].sort((a, b) => b.placements - a.placements || a.companyName.localeCompare(b.companyName)),
  };
}

async function reports() {
  const [students, companies, opportunities, applications, placements, attendanceRows, evaluations, certificates, marks] = await Promise.all([
    countBy(Student, "verificationStatus"), countBy(Company, "approvalStatus"), countBy(OJTOpportunity, "status"),
    countBy(Application, "status"), countBy(AssignedOJT, "status"),
    Attendance.aggregate([{ $group: { _id: "$approvalStatus", entries: { $sum: 1 }, hours: { $sum: "$hoursLogged" } } }]),
    countBy(Evaluation, "resultStatus"), countBy(Certificate, "status"),
    Evaluation.aggregate([{ $match: { resultStatus: ST.RESULT.FINALIZED, totalMarks: { $ne: null } } }, { $group: { _id: null, avg: { $avg: "$totalMarks" }, n: { $sum: 1 } } }]),
  ]);
  const attendance = Object.fromEntries(Object.values(ST.APPROVAL).map((k) => [k, { entries: 0, hours: 0 }]));
  attendanceRows.forEach((r) => { attendance[r._id] = { entries: r.entries, hours: r.hours }; });
  return {
    studentsByVerification: withZeros(students, Object.values(ST.STUDENT)),
    companiesByApproval: withZeros(companies, Object.values(ST.COMPANY)),
    opportunitiesByStatus: withZeros(opportunities, Object.values(ST.OPP)),
    applicationsByStatus: withZeros(applications, Object.values(ST.APP)),
    placementsByStatus: withZeros(placements, Object.values(ST.OJT)),
    attendanceByApproval: attendance,
    evaluationsByResult: withZeros(evaluations, Object.values(ST.RESULT)),
    certificatesByStatus: withZeros(certificates, Object.values(ST.CERT)),
    averageFinalMarks: marks[0] ? Math.round(marks[0].avg * 10) / 10 : null,
    finalizedEvaluations: marks[0] ? marks[0].n : 0,
  };
}

const col = (key, header) => ({ key, header });
const byId = (docs) => new Map(docs.map((d) => [d._id, d]));

const EXPORTS = {
  users: {
    columns: [col("id", "User ID"), col("email", "Email"), col("role", "Role"), col("status", "Status"), col("emailVerified", "Email Verified"), col("createdAt", "Created At"), col("name", "Name")],
    async rows() {
      const users = await User.find({}).select("email role status emailVerified createdAt").sort({ _id: 1 }).limit(EXPORT_LIMIT).lean();
      const names = new Map();
      for (const Model of [Student, Faculty, models.CollegeCoordinator, models.Administrator, models.CompanyCoordinator]) {
        (await Model.find({}).select("userId name").lean()).forEach((p) => names.set(p.userId, p.name));
      }
      return users.map((u) => ({ id: u._id, email: u.email, role: u.role, status: u.status, emailVerified: u.emailVerified ? "Yes" : "No", createdAt: u.createdAt ? new Date(u.createdAt).toISOString() : "", name: names.get(u._id) || "" }));
    },
  },
  applications: {
    columns: [col("id", "Application ID"), col("student", "Student"), col("rollNumber", "Roll Number"), col("opportunity", "Opportunity"), col("company", "Company"), col("status", "Status"), col("appliedOn", "Applied On"), col("reviewedOn", "Reviewed On")],
    async rows() {
      const apps = await Application.find({}).sort({ _id: 1 }).limit(EXPORT_LIMIT).lean();
      const [st, op, co] = await Promise.all([Student.find({}).lean(), OJTOpportunity.find({}).lean(), Company.find({}).lean()]);
      const S = byId(st), O = byId(op), C = byId(co);
      return apps.map((a) => {
        const o = O.get(a.opportunityId) || {};
        return { id: a._id, student: (S.get(a.studentId) || {}).name, rollNumber: (S.get(a.studentId) || {}).rollNumber, opportunity: o.title, company: (C.get(o.companyId) || {}).companyName, status: a.status, appliedOn: a.appliedOn, reviewedOn: a.reviewedOn };
      });
    },
  },
  ojt: {
    columns: [col("id", "OJT ID"), col("student", "Student"), col("rollNumber", "Roll Number"), col("company", "Company"), col("mentor", "Mentor"), col("status", "Status"), col("startDate", "Start Date"), col("endDate", "End Date"), col("requiredHours", "Required Hours")],
    async rows() {
      const ojts = await AssignedOJT.find({}).sort({ _id: 1 }).limit(EXPORT_LIMIT).lean();
      const [st, co, fa] = await Promise.all([Student.find({}).lean(), Company.find({}).lean(), Faculty.find({}).lean()]);
      const S = byId(st), C = byId(co), F = byId(fa);
      return ojts.map((j) => ({ id: j._id, student: (S.get(j.studentId) || {}).name, rollNumber: (S.get(j.studentId) || {}).rollNumber, company: (C.get(j.companyId) || {}).companyName, mentor: (F.get(j.facultyId) || {}).name, status: j.status, startDate: j.startDate, endDate: j.endDate, requiredHours: j.requiredHours }));
    },
  },
  evaluations: {
    columns: [col("id", "Evaluation ID"), col("ojtId", "OJT ID"), col("student", "Student"), col("hoursMarks", "Hours"), col("performanceMarks", "Performance"), col("punctualityMarks", "Punctuality"), col("weeklyReportMarks", "Weekly Reports"), col("finalReportMarks", "Final Report"), col("vivaMarks", "Viva"), col("totalMarks", "Total"), col("companyStatus", "Company Status"), col("collegeStatus", "College Status"), col("resultStatus", "Result")],
    async rows() {
      const evs = await Evaluation.find({}).sort({ _id: 1 }).limit(EXPORT_LIMIT).lean();
      const [ojts, st] = await Promise.all([AssignedOJT.find({}).lean(), Student.find({}).lean()]);
      const J = byId(ojts), S = byId(st);
      return evs.map((e) => ({ id: e._id, ojtId: e.assignedOjtId, student: (S.get((J.get(e.assignedOjtId) || {}).studentId) || {}).name, hoursMarks: e.hoursMarks, performanceMarks: e.performanceMarks, punctualityMarks: e.punctualityMarks, weeklyReportMarks: e.weeklyReportMarks, finalReportMarks: e.finalReportMarks, vivaMarks: e.vivaMarks, totalMarks: e.totalMarks, companyStatus: e.companyStatus, collegeStatus: e.collegeStatus, resultStatus: e.resultStatus }));
    },
  },
};

async function exportCsv(actor, type) {
  const def = EXPORTS[type];
  const rows = await def.rows();
  await auditLog(actor, "EXPORT_DATA", "export", type, null, { rows: rows.length }, null);
  return { fileName: `${type}-${new Date().toISOString().slice(0, 10)}.csv`, csv: toCsv(rows, def.columns) };
}

module.exports = { dashboard, analytics, reports, exportCsv };
