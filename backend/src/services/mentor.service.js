const mongoose = require("mongoose");

const model = (name) => mongoose.model(name);
const ACTIVE = ["Assigned", "Ongoing"];
const VIEWABLE = ["Assigned", "Ongoing", "Completed"];

const approvedHours = (rows) =>
  rows
    .filter((r) => r.approvalStatus === "Approved")
    .reduce((sum, r) => sum + r.hoursLogged, 0);

async function getDashboard(facultyId, userId) {
  const placements = await model("AssignedOJT")
    .find({ facultyId, status: { $in: ACTIVE } })
    .select("_id")
    .lean();
  const ids = placements.map((p) => p._id);

  const [pendingDiaries, pendingReports, approvedReports, notifications] = await Promise.all([
    model("WeeklyReport").countDocuments({ assignedOjtId: { $in: ids }, status: "Submitted" }),
    model("FinalReport").countDocuments({ assignedOjtId: { $in: ids }, status: "Submitted" }),
    model("FinalReport").find({ assignedOjtId: { $in: ids }, status: "Approved" }).lean(),
    model("Notification").find({ userId }).sort({ sentOn: -1, _id: -1 }).limit(5).lean(),
  ]);

  const upcomingVivas = await countPendingVivas(approvedReports.map((r) => r.assignedOjtId));

  return {
    assignedStudents: ids.length,
    pendingDiaries,
    pendingReports,
    upcomingVivas,
    notifications,
  };
}

async function countPendingVivas(ojtIds) {
  const done = await model("Evaluation").countDocuments({
    assignedOjtId: { $in: ojtIds },
    collegeStatus: "Submitted",
  });
  return ojtIds.length - done;
}

async function getStudents(facultyId) {
  const placements = await model("AssignedOJT")
    .find({ facultyId, status: { $in: ACTIVE } })
    .lean();

  const [students, companies, attendance] = await Promise.all([
    model("Student").find({ _id: { $in: placements.map((p) => p.studentId) } }).lean(),
    model("Company").find({ _id: { $in: placements.map((p) => p.companyId) } }).lean(),
    model("Attendance").find({ assignedOjtId: { $in: placements.map((p) => p._id) } }).lean(),
  ]);

  return placements.map((p) => {
    const student = students.find((s) => s._id === p.studentId);
    const company = companies.find((c) => c._id === p.companyId);
    return {
      ojtId: p._id,
      studentId: p.studentId,
      name: student?.name,
      rollNumber: student?.rollNumber,
      department: student?.department,
      companyName: company?.companyName,
      status: p.status,
      startDate: p.startDate,
      endDate: p.endDate,
      approvedHours: approvedHours(attendance.filter((a) => a.assignedOjtId === p._id)),
      requiredHours: p.requiredHours,
    };
  });
}

async function getStudentDetail(facultyId, ojtId) {
  const p = await model("AssignedOJT")
    .findOne({ _id: ojtId, facultyId, status: { $in: VIEWABLE } })
    .lean();
  if (!p) return null;

  const [student, company, supervisor, attendance, diaries] = await Promise.all([
    model("Student").findById(p.studentId).lean(),
    model("Company").findById(p.companyId).lean(),
    p.supervisorId ? model("CompanyCoordinator").findById(p.supervisorId).lean() : null,
    model("Attendance").find({ assignedOjtId: p._id }).lean(),
    model("WeeklyReport")
      .find({ assignedOjtId: p._id, status: { $ne: "Draft" } })
      .sort({ weekNumber: 1 })
      .select("weekNumber status isLate submittedOn")
      .lean(),
  ]);

  const countBy = (field, value) => attendance.filter((a) => a[field] === value).length;

  return {
    ojtId: p._id,
    status: p.status,
    startDate: p.startDate,
    endDate: p.endDate,
    student: student && {
      id: student._id,
      name: student.name,
      rollNumber: student.rollNumber,
      department: student.department,
      phone: student.phone,
    },
    companyName: company?.companyName,
    supervisor: supervisor && { name: supervisor.name, designation: supervisor.designation },
    hours: { approved: approvedHours(attendance), required: p.requiredHours },
    attendance: {
      present: countBy("status", "Present"),
      halfDay: countBy("status", "Half Day"),
      absent: countBy("status", "Absent"),
      pendingApproval: countBy("approvalStatus", "Pending"),
    },
    diaries,
  };
}

// Everything that goes into the student PDF. Returns null if the student is not this mentor's.
async function getStudentReport(facultyId, ojtId) {
  const p = await model("AssignedOJT")
    .findOne({ _id: ojtId, facultyId, status: { $in: VIEWABLE } })
    .lean();
  if (!p) return null;

  const [student, company, supervisor, mentor, attendance, diaries, finalReport, evaluation, certificate, setting] =
    await Promise.all([
      model("Student").findById(p.studentId).lean(),
      model("Company").findById(p.companyId).lean(),
      p.supervisorId ? model("CompanyCoordinator").findById(p.supervisorId).lean() : null,
      model("Faculty").findById(p.facultyId).lean(),
      model("Attendance").find({ assignedOjtId: p._id }).lean(),
      model("WeeklyReport").find({ assignedOjtId: p._id, status: { $ne: "Draft" } }).sort({ weekNumber: 1 }).lean(),
      model("FinalReport").findOne({ assignedOjtId: p._id }).lean(),
      model("Evaluation").findOne({ assignedOjtId: p._id }).lean(),
      model("Certificate").findOne({ assignedOjtId: p._id }).lean(),
      model("Setting").findOne({}).lean(),
    ]);
  const user = student?.userId ? await model("User").findById(student.userId).lean() : null;

  const countBy = (field, value) => attendance.filter((a) => a[field] === value).length;

  return {
    generatedOn: new Date(),
    student: { ...(student || {}), email: user?.email },
    placement: { ojtId: p._id, status: p.status, startDate: p.startDate, endDate: p.endDate },
    company: company || {},
    supervisor: supervisor || {},
    mentor: mentor || {},
    hours: { approved: approvedHours(attendance), required: p.requiredHours },
    attendance: {
      present: countBy("status", "Present"),
      halfDay: countBy("status", "Half Day"),
      absent: countBy("status", "Absent"),
      pendingApproval: countBy("approvalStatus", "Pending"),
    },
    diaries,
    finalReport,
    evaluation,
    certificate,
    passMark: setting?.passMark ?? null,
  };
}

module.exports = { getDashboard, getStudents, getStudentDetail, getStudentReport };
