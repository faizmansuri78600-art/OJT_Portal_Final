const mongoose = require("mongoose");
const { notify } = require("./notification.service");

const model = (name) => mongoose.model(name);
const ACTIVE = ["Assigned", "Ongoing"];
const VIEWABLE = ["Assigned", "Ongoing", "Completed"];

const fail = (status, code, message) => ({ error: { status, code, message } });

async function listReports(facultyId) {
  const placements = await model("AssignedOJT")
    .find({ facultyId, status: { $in: VIEWABLE } })
    .lean();
  const reports = await model("FinalReport")
    .find({ assignedOjtId: { $in: placements.map((p) => p._id) } })
    .sort({ submittedOn: -1 })
    .lean();
  const students = await model("Student")
    .find({ _id: { $in: placements.map((p) => p.studentId) } })
    .lean();

  return reports.map((report) => {
    const placement = placements.find((p) => p._id === report.assignedOjtId);
    const student = students.find((s) => s._id === placement.studentId);
    return { ...report, studentName: student?.name, rollNumber: student?.rollNumber };
  });
}

async function reviewReport(facultyId, reportId, { status, facultyRemarks }) {
  const report = await model("FinalReport").findById(reportId).lean();
  const placement =
    report &&
    (await model("AssignedOJT")
      .findOne({ _id: report.assignedOjtId, facultyId, status: { $in: ACTIVE } })
      .lean());
  if (!placement) return fail(404, "NOT_FOUND", "Report not found");

  const updated = await model("FinalReport")
    .findOneAndUpdate(
      { _id: reportId, status: "Submitted" },
      { $set: { status, facultyRemarks: facultyRemarks || "" } },
      { new: true, runValidators: true }
    )
    .lean();
  if (!updated) return fail(409, "CONFLICT", "Report is not awaiting review");

  const student = await model("Student").findById(placement.studentId).lean();
  if (student) {
    const result = status === "Approved" ? "was approved" : "needs changes";
    await notify(student.userId, {
      type: "ReportReviewed",
      message: `Your final report ${result}.`,
      link: "/student/reports",
    });
  }

  return { data: updated };
}

module.exports = { listReports, reviewReport };
