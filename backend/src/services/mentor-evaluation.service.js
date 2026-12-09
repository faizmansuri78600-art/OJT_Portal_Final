const mongoose = require("mongoose");
const nextId = require("../utils/nextId");
const { notify } = require("./notification.service");

const model = (name) => mongoose.model(name);
const ACTIVE = ["Assigned", "Ongoing"];
const VIEWABLE = ["Assigned", "Ongoing", "Completed"];
const MARK_FIELDS = ["weeklyReportMarks", "finalReportMarks", "vivaMarks"];

const fail = (status, code, message) => ({ error: { status, code, message } });

const findPlacement = (facultyId, ojtId, statuses) =>
  model("AssignedOJT").findOne({ _id: ojtId, facultyId, status: { $in: statuses } }).lean();

async function approvedHours(ojtId) {
  const rows = await model("Attendance").find({ assignedOjtId: ojtId, approvalStatus: "Approved" }).lean();
  return rows.reduce((sum, r) => sum + r.hoursLogged, 0);
}

async function getEvaluation(facultyId, ojtId) {
  const placement = await findPlacement(facultyId, ojtId, VIEWABLE);
  if (!placement) return fail(404, "NOT_FOUND", "Student not found");

  const [evaluation, report] = await Promise.all([
    model("Evaluation").findOne({ assignedOjtId: ojtId }).lean(),
    model("FinalReport").findOne({ assignedOjtId: ojtId }).lean(),
  ]);

  const data = evaluation || {
    assignedOjtId: ojtId,
    collegeStatus: "Draft",
    weeklyReportMarks: null,
    finalReportMarks: null,
    vivaMarks: null,
  };
  return { data: { ...data, finalReportStatus: report ? report.status : null } };
}

async function saveDraft(facultyId, ojtId, marks) {
  const placement = await findPlacement(facultyId, ojtId, ACTIVE);
  if (!placement) return fail(404, "NOT_FOUND", "Student not found");

  if (marks.vivaMarks !== undefined) {
    const report = await model("FinalReport").findOne({ assignedOjtId: ojtId }).lean();
    if (!report || report.status !== "Approved") {
      return fail(409, "REPORT_NOT_APPROVED", "Viva marks can be entered only after the final report is approved");
    }
  }

  const existing = await model("Evaluation").findOne({ assignedOjtId: ojtId }).lean();
  if (existing && (existing.collegeStatus === "Submitted" || existing.resultStatus === "Finalized")) {
    return fail(409, "LOCKED", "Evaluation is already submitted");
  }

  const filter = { assignedOjtId: ojtId, collegeStatus: { $ne: "Submitted" }, resultStatus: { $ne: "Finalized" } };
  const update = { $set: { ...marks, evaluatedByFacultyId: facultyId } };

  let saved = await model("Evaluation").findOneAndUpdate(filter, update, { new: true, runValidators: true }).lean();

  if (!saved) {
    if (existing) return fail(409, "LOCKED", "Evaluation is already submitted");
    try {
      const _id = await nextId("evaluations");
      saved = await model("Evaluation").create({
        _id,
        assignedOjtId: ojtId,
        collegeStatus: "Draft",
        ...marks,
        evaluatedByFacultyId: facultyId,
      });
      saved = saved.toObject();
    } catch (err) {
      if (err.code !== 11000) throw err;
      // The company created the document at the same moment: update it instead.
      saved = await model("Evaluation").findOneAndUpdate(filter, update, { new: true, runValidators: true }).lean();
      if (!saved) return fail(409, "LOCKED", "Evaluation is already submitted");
    }
  }
  return { data: saved };
}

async function submitEvaluation(facultyId, ojtId) {
  const placement = await findPlacement(facultyId, ojtId, ACTIVE);
  if (!placement) return fail(404, "NOT_FOUND", "Student not found");

  const evaluation = await model("Evaluation").findOne({ assignedOjtId: ojtId }).lean();
  if (!evaluation) return fail(400, "MARKS_MISSING", "Save all marks before submitting");
  if (evaluation.collegeStatus === "Submitted" || evaluation.resultStatus === "Finalized") {
    return fail(409, "LOCKED", "Evaluation is already submitted");
  }
  if (MARK_FIELDS.some((f) => typeof evaluation[f] !== "number")) {
    return fail(400, "MARKS_MISSING", "Weekly, final report and viva marks are all required");
  }

  const report = await model("FinalReport").findOne({ assignedOjtId: ojtId }).lean();
  if (!report || report.status !== "Approved") {
    return fail(409, "REPORT_NOT_APPROVED", "Final report must be approved first");
  }

  const submitted = await model("Evaluation")
    .findOneAndUpdate(
      { _id: evaluation._id, collegeStatus: { $ne: "Submitted" }, resultStatus: { $ne: "Finalized" } },
      { $set: { collegeStatus: "Submitted", collegeSubmittedOn: new Date(), evaluatedByFacultyId: facultyId } },
      { new: true }
    )
    .lean();
  if (!submitted) return fail(409, "LOCKED", "Evaluation is already submitted");

  let result = submitted;
  const hours = await approvedHours(ojtId);
  if (submitted.companyStatus === "Submitted" && hours >= placement.requiredHours) {
    result = await model("Evaluation")
      .findOneAndUpdate({ _id: submitted._id, resultStatus: { $ne: "Finalized" } }, { $set: { resultStatus: "Ready" } }, { new: true })
      .lean();

    const coordinators = await model("CollegeCoordinator").find({}).lean();
    await Promise.all(
      coordinators.map((c) =>
        notify(c.userId, {
          type: "ResultReady",
          message: `Result is ready to finalise for placement ${ojtId}.`,
          link: "/coordinator/tracking",
        })
      )
    );
  }

  return { data: result };
}

module.exports = { getEvaluation, saveDraft, submitEvaluation };
