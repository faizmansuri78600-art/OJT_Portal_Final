const Evaluation = require("../models/Evaluation");
const Student = require("../models/Student");
const idModule = require("../utils/nextId");
const { httpError } = require("./companyProfile.service"); // from Step 1
const {
  dayIST,
  requireApproved,
  ownPlacement,
  approvedHoursFor,
  requiredHoursOf,
  notifyCoordinators,
} = require("./companyShared");

const nextId = idModule.nextId || idModule;

// 8.2: round(20 x approved / required), capped at 20
const computeHoursMarks = (approved, required) =>
  required > 0 ? Math.min(20, Math.round((20 * approved) / required)) : 0;

async function context(companyId, ojtId) {
  const placement = await ownPlacement(companyId, ojtId);
  const approvedHours = (await approvedHoursFor([ojtId])).get(ojtId) || 0;
  const requiredHours = await requiredHoursOf(placement);
  const endPassed = Boolean(placement.endDate) && placement.endDate < dayIST();
  return {
    placement,
    approvedHours,
    requiredHours,
    hoursMarks: computeHoursMarks(approvedHours, requiredHours),
    // Available when hours are reached or the end date has passed (and the OJT is running)
    canEvaluate: placement.status === "Ongoing" && (approvedHours >= requiredHours || endPassed),
  };
}

async function getOne(companyId, ojtId) {
  const ctx = await context(companyId, ojtId);
  const evaluation = await Evaluation.findOne({ assignedOjtId: ojtId }).lean();
  return {
    evaluation,
    placementStatus: ctx.placement.status,
    approvedHours: ctx.approvedHours,
    requiredHours: ctx.requiredHours,
    hoursMarks: evaluation?.hoursMarks ?? ctx.hoursMarks,
    canEvaluate: ctx.canEvaluate && evaluation?.companyStatus !== "Submitted",
  };
}

function assertWritable(ctx, evaluation) {
  if (ctx.placement.status !== "Ongoing") {
    throw httpError(409, "INVALID_STATUS", "Evaluation is only possible while the placement is Ongoing");
  }
  if (!ctx.canEvaluate) {
    throw httpError(409, "NOT_ELIGIBLE", "Evaluation opens when approved hours reach the requirement or the end date has passed"); // S36
  }
  if (evaluation?.companyStatus === "Submitted") {
    throw httpError(409, "ALREADY_SUBMITTED", "Company evaluation is already submitted and read-only");
  }
}

async function upsertDraft(ojtId, set, existing) {
  const setOnInsert = { companyStatus: "Draft", collegeStatus: "Draft", resultStatus: "Not Ready" };
  if (!existing) setOnInsert._id = await nextId("evaluations");
  const run = () =>
    Evaluation.findOneAndUpdate(
      { assignedOjtId: ojtId },
      { $set: set, $setOnInsert: setOnInsert },
      { upsert: true, new: true }
    ).lean();
  try {
    return await run();
  } catch (err) {
    if (err && err.code === 11000) {
      // The mentor side created the document at the same moment: update it instead.
      return Evaluation.findOneAndUpdate({ assignedOjtId: ojtId }, { $set: set }, { new: true }).lean();
    }
    throw err;
  }
}

async function saveDraft(companyId, ojtId, data) {
  await requireApproved(companyId);
  const ctx = await context(companyId, ojtId);
  const existing = await Evaluation.findOne({ assignedOjtId: ojtId }).lean();
  assertWritable(ctx, existing);
  return upsertDraft(ojtId, { ...data, hoursMarks: ctx.hoursMarks }, existing);
}

// Race-safe: whichever side submits last flips the result to Ready (R13).
async function markReadyIfComplete(evaluationId, hoursMet) {
  if (!hoursMet) return null;
  return Evaluation.findOneAndUpdate(
    { _id: evaluationId, companyStatus: "Submitted", collegeStatus: "Submitted", resultStatus: "Not Ready" },
    { $set: { resultStatus: "Ready" } },
    { new: true }
  ).lean();
}

async function submit(companyId, profileId, ojtId) {
  await requireApproved(companyId);
  const ctx = await context(companyId, ojtId);
  const existing = await Evaluation.findOne({ assignedOjtId: ojtId }).lean();
  assertWritable(ctx, existing);

  if (!existing || existing.performanceMarks == null || existing.punctualityMarks == null) {
    throw httpError(400, "MARKS_MISSING", "Enter performance and punctuality marks before submitting");
  }

  const submitted = await Evaluation.findOneAndUpdate(
    { _id: existing._id, companyStatus: { $ne: "Submitted" } },
    {
      $set: {
        companyStatus: "Submitted",
        companySubmittedOn: new Date(),
        evaluatedByCoordinatorId: profileId,
        hoursMarks: ctx.hoursMarks,
      },
    },
    { new: true }
  ).lean();
  if (!submitted) throw httpError(409, "ALREADY_SUBMITTED", "Company evaluation is already submitted");

  const ready = await markReadyIfComplete(existing._id, ctx.approvedHours >= ctx.requiredHours);

  const student = await Student.findById(ctx.placement.studentId).select("name rollNumber").lean();
  const who = `${student?.name || "a student"} (${student?.rollNumber || ojtId})`;
  await notifyCoordinators(
    ready ? `Result ready to finalise for ${who}.` : `Company evaluation submitted for ${who}.`,
    "/coordinator/tracking"
  );

  return ready || submitted;
}

module.exports = { getOne, saveDraft, submit, computeHoursMarks };
