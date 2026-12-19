// OWNER: Sameer. Final report (R11, scenario S31).
const { FinalReport, Student } = require("../models");
const ST = require("../constants/statuses");
const ApiError = require("../utils/ApiError");
const nextId = require("../utils/nextId");
const { todayIST } = require("../utils/dates");
const c = require("./activityCommon.service");

// The route removes the uploaded file when this function throws.
async function submitFinal(studentId, file) {
  if (!file) throw ApiError.badRequest("File is required (form field name: file)", "FILE_REQUIRED");
  const placement = await c.findMyPlacement(studentId);
  c.assertOngoing(placement);

  const hours = await c.hoursSummary(placement);
  if (hours.approved < hours.required) {
    throw ApiError.conflict(`Final report can be uploaded only after ${hours.required} approved hours (you have ${hours.approved}).`, "HOURS_NOT_COMPLETE"); // S31
  }

  const existing = await FinalReport.findOne({ assignedOjtId: placement._id }).lean();
  let doc;
  if (existing) {
    if (existing.status !== ST.REPORT.CHANGES_REQUESTED) {
      throw ApiError.conflict(`A final report is already ${existing.status}`, "REPORT_EXISTS");
    }
    doc = await FinalReport.findOneAndUpdate(
      { _id: existing._id, status: ST.REPORT.CHANGES_REQUESTED },
      { $set: { fileUrl: file.path, submittedOn: todayIST(), status: ST.REPORT.SUBMITTED } },
      { new: true }
    ).lean();
    if (!doc) throw ApiError.conflict("The report changed just now. Reload and try again.", "REPORT_EXISTS");
    c.safeUnlink(existing.fileUrl);
  } else {
    try {
      const created = await FinalReport.create({
        _id: await nextId("finalreports"), assignedOjtId: placement._id, fileUrl: file.path,
        submittedOn: todayIST(), status: ST.REPORT.SUBMITTED, facultyRemarks: null,
      });
      doc = created.toObject();
    } catch (e) {
      if (e.code === 11000) throw ApiError.conflict("A final report already exists", "REPORT_EXISTS");
      throw e;
    }
  }

  const student = await Student.findById(studentId).select("name").lean();
  await c.notifyMentor(placement, {
    type: "FinalReportSubmitted", message: `Final report submitted by ${student ? student.name : "a student"}.`, link: "/mentor/reports",
  });
  return doc;
}

async function getMine(studentId) {
  const placement = await c.findMyPlacement(studentId);
  if (!placement) return { placement: null, report: null, hours: null, canUpload: false, reason: "No OJT placement found" };

  const [report, hours] = await Promise.all([FinalReport.findOne({ assignedOjtId: placement._id }).lean(), c.hoursSummary(placement)]);
  let reason = null;
  if (placement.status !== ST.OJT.ONGOING) reason = `The OJT is ${placement.status}`;
  else if (hours.approved < hours.required) reason = `Available after ${hours.required} approved hours (you have ${hours.approved})`;
  else if (report && report.status !== ST.REPORT.CHANGES_REQUESTED) reason = `Report is ${report.status}`;
  return {
    placement: { id: placement._id, status: placement.status },
    report: report || null,
    hours: { required: hours.required, approved: hours.approved },
    canUpload: reason === null,
    reason,
  };
}

module.exports = { submitFinal, getMine };
