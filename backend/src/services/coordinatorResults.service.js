const mongoose = require("mongoose");
const ApiError = require("../utils/ApiError");
const ST = require("../constants/statuses");
const { todayIST } = require("../utils/dates");
const { notify } = require("./notification.service");

const model = (name) => mongoose.model(name);
const DEFAULT_PASS_MARK = 40;

// The six marks of the 100-mark evaluation and their limits (blueprint section 8.2).
const MARK_LIMITS = {
  hoursMarks: 20,
  performanceMarks: 20,
  punctualityMarks: 10,
  weeklyReportMarks: 15,
  finalReportMarks: 20,
  vivaMarks: 15,
};

// Sum of the six marks, or null while any of them is missing.
function sumMarks(e) {
  let total = 0;
  for (const key of Object.keys(MARK_LIMITS)) {
    if (typeof e[key] !== "number") return null;
    total += e[key];
  }
  return total;
}

// Sum of some marks, or null while any of them is missing.
function subtotal(e, keys) {
  let total = 0;
  for (const key of keys) {
    if (typeof e[key] !== "number") return null;
    total += e[key];
  }
  return total;
}

const passMarkOf = (settings) => (settings && typeof settings.passMark === "number" ? settings.passMark : DEFAULT_PASS_MARK);

// Runs fn(session) in one transaction (R20). withTransaction retries automatically on a write conflict.
async function inTransaction(fn) {
  const session = await mongoose.startSession();
  let result;
  try {
    await session.withTransaction(async () => {
      result = await fn(session);
    });
  } finally {
    await session.endSession();
  }
  return result;
}

// GET /coordinator/results - evaluations whose resultStatus is Ready or Finalized.
async function listResults({ resultStatus, page = 1, limit = 20 } = {}) {
  const filter = resultStatus
    ? { resultStatus }
    : { resultStatus: { $in: [ST.RESULT.READY, ST.RESULT.FINALIZED] } };

  const [settings, total, evaluations] = await Promise.all([
    model("Setting").findById("global").lean(),
    model("Evaluation").countDocuments(filter),
    model("Evaluation")
      .find(filter)
      .sort({ resultStatus: -1, _id: 1 }) // "Ready" first, then "Finalized"
      .skip((page - 1) * limit)
      .limit(limit)
      .lean(),
  ]);
  const passMark = passMarkOf(settings);

  const ojtIds = evaluations.map((e) => e.assignedOjtId);
  const placements = await model("AssignedOJT").find({ _id: { $in: ojtIds } }).lean();
  const [students, companies, faculties, hours] = await Promise.all([
    model("Student").find({ _id: { $in: placements.map((p) => p.studentId) } }).lean(),
    model("Company").find({ _id: { $in: placements.map((p) => p.companyId) } }).select("companyName").lean(),
    model("Faculty").find({ _id: { $in: placements.map((p) => p.facultyId) } }).select("name").lean(),
    model("Attendance").aggregate([
      { $match: { assignedOjtId: { $in: ojtIds }, approvalStatus: ST.APPROVAL.APPROVED } },
      { $group: { _id: "$assignedOjtId", hours: { $sum: "$hoursLogged" } } },
    ]),
  ]);

  const placementById = new Map(placements.map((p) => [p._id, p]));
  const studentById = new Map(students.map((s) => [s._id, s]));
  const companyById = new Map(companies.map((c) => [c._id, c]));
  const facultyById = new Map(faculties.map((f) => [f._id, f]));
  const hoursById = new Map(hours.map((h) => [h._id, h.hours]));

  const items = evaluations.map((e) => {
    const p = placementById.get(e.assignedOjtId) || {};
    const s = studentById.get(p.studentId);
    const c = companyById.get(p.companyId);
    const f = facultyById.get(p.facultyId);
    const finalized = e.resultStatus === ST.RESULT.FINALIZED;
    const totalMarks = finalized && typeof e.totalMarks === "number" ? e.totalMarks : sumMarks(e);
    return {
      ojtId: e.assignedOjtId,
      evaluationId: e._id,
      resultStatus: e.resultStatus,
      companyStatus: e.companyStatus,
      collegeStatus: e.collegeStatus,
      placementStatus: p.status || null,
      student: s ? { id: s._id, name: s.name, rollNumber: s.rollNumber, department: s.department } : null,
      company: c ? { id: c._id, companyName: c.companyName } : null,
      mentor: f ? { id: f._id, name: f.name } : null,
      requiredHours: p.requiredHours || null,
      approvedHours: hoursById.get(e.assignedOjtId) || 0,
      companyMarks: {
        hours: e.hoursMarks,
        performance: e.performanceMarks,
        punctuality: e.punctualityMarks,
        subtotal: subtotal(e, ["hoursMarks", "performanceMarks", "punctualityMarks"]),
      },
      collegeMarks: {
        weeklyReports: e.weeklyReportMarks,
        finalReport: e.finalReportMarks,
        viva: e.vivaMarks,
        subtotal: subtotal(e, ["weeklyReportMarks", "finalReportMarks", "vivaMarks"]),
      },
      totalMarks,
      passMark,
      passed: totalMarks === null ? null : totalMarks >= passMark,
      evaluatedOn: e.evaluatedOn || null,
      finalizedOn: e.finalizedOn || null,
    };
  });

  return { items, page, limit, total };
}

async function notifyCompany(companyId, payload, session) {
  const contacts = await model("CompanyCoordinator").find({ companyId }).session(session).lean();
  for (const c of contacts) await notify(c.userId, payload, session);
}

// POST /coordinator/results/:ojtId/finalize  (TRANSACTION)
// Only when resultStatus is Ready. The server calculates totalMarks; nothing is taken from the client.
// Evaluation -> Finalized and placement -> Completed happen together or not at all.
async function finalizeResult(coordinatorId, ojtId) {
  return inTransaction(async (session) => {
    const ojt = await model("AssignedOJT").findById(ojtId).session(session).lean();
    if (!ojt) throw ApiError.notFound("Placement not found", "OJT_NOT_FOUND");

    const evaluation = await model("Evaluation").findOne({ assignedOjtId: ojtId }).session(session).lean();
    if (!evaluation) throw ApiError.notFound("No evaluation exists for this placement", "EVALUATION_NOT_FOUND");

    if (evaluation.resultStatus === ST.RESULT.FINALIZED) {
      throw ApiError.conflict("Result is already finalized", "ALREADY_FINALIZED");
    }
    if (evaluation.resultStatus !== ST.RESULT.READY) {
      throw ApiError.conflict("Result is not ready: both evaluations must be submitted first", "NOT_READY");
    }
    if (ojt.status !== ST.OJT.ONGOING) {
      throw ApiError.conflict("Only an Ongoing placement can be finalized (this one is " + ojt.status + ")", "INVALID_STATE");
    }

    const totalMarks = sumMarks(evaluation);
    if (totalMarks === null) {
      throw ApiError.conflict("All six marks must be entered before finalizing", "INCOMPLETE_MARKS");
    }
    for (const [key, max] of Object.entries(MARK_LIMITS)) {
      if (evaluation[key] < 0 || evaluation[key] > max) {
        throw ApiError.conflict(key + " must be between 0 and " + max, "INVALID_MARKS");
      }
    }

    const settings = await model("Setting").findById("global").session(session).lean();
    const passMark = passMarkOf(settings);
    const passed = totalMarks >= passMark;

    // Both updates are guarded by the current status, so a second coordinator cannot finalize twice.
    const finalized = await model("Evaluation")
      .findOneAndUpdate(
        { _id: evaluation._id, resultStatus: ST.RESULT.READY },
        {
          $set: {
            totalMarks,
            evaluatedOn: todayIST(),
            resultStatus: ST.RESULT.FINALIZED,
            finalizedByCoordinatorId: coordinatorId,
            finalizedOn: new Date(),
          },
        },
        { new: true, session }
      )
      .lean();
    if (!finalized) throw ApiError.conflict("Result is already finalized", "ALREADY_FINALIZED");

    const completed = await model("AssignedOJT")
      .findOneAndUpdate({ _id: ojtId, status: ST.OJT.ONGOING }, { $set: { status: ST.OJT.COMPLETED } }, { new: true, session })
      .lean();
    if (!completed) throw ApiError.conflict("Placement was changed by someone else, try again", "CONFLICT");

    const [student, faculty] = await Promise.all([
      model("Student").findById(ojt.studentId).session(session).lean(),
      model("Faculty").findById(ojt.facultyId).session(session).lean(),
    ]);
    const who = student ? student.name : "the student";

    if (student) {
      await notify(student.userId, {
        type: "ResultFinalized",
        message: passed
          ? "Your OJT result is final: " + totalMarks + "/100. The company will issue your certificate."
          : "Your OJT result is final: " + totalMarks + "/100, which is below the pass mark of " + passMark + ". No certificate will be issued.",
        link: "/student/certificates",
      }, session);
    }
    if (faculty) {
      await notify(faculty.userId, {
        type: "ResultFinalized",
        message: "The OJT result of " + who + " is final: " + totalMarks + "/100.",
        link: "/mentor/students",
      }, session);
    }
    await notifyCompany(ojt.companyId, {
      type: "ResultFinalized",
      message: passed
        ? "The result of " + who + " is final (" + totalMarks + "/100). You can now issue the certificate."
        : "The result of " + who + " is final (" + totalMarks + "/100), below the pass mark of " + passMark + ". No certificate can be issued.",
      link: "/company/certificates",
    }, session);

    return {
      ojtId,
      evaluationId: finalized._id,
      resultStatus: finalized.resultStatus,
      totalMarks,
      passMark,
      passed,
      placementStatus: completed.status,
      evaluatedOn: finalized.evaluatedOn,
      finalizedOn: finalized.finalizedOn,
    };
  });
}

module.exports = { listResults, finalizeResult, sumMarks };
