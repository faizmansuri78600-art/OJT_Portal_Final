const mongoose = require("mongoose");
const ApiError = require("../utils/ApiError");
const ST = require("../constants/statuses");
const { notify } = require("./notification.service");

const model = (name) => mongoose.model(name);

// Strict calendar check: "2027-02-31" must be rejected (Date.parse alone would accept it).
function isRealDate(s) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(s)) return false;
  const d = new Date(s + "T00:00:00Z");
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === s;
}

async function notifyAll(ojt, payload) {
  const [student, faculty, contacts] = await Promise.all([
    model("Student").findById(ojt.studentId).select("userId").lean(),
    model("Faculty").findById(ojt.facultyId).select("userId").lean(),
    model("CompanyCoordinator").find({ companyId: ojt.companyId }).select("userId").lean(),
  ]);
  const receivers = [student && student.userId, faculty && faculty.userId, ...contacts.map((c) => c.userId)];
  for (const userId of receivers.filter(Boolean)) {
    await notify(userId, payload);
  }
}

const summary = (p) => ({
  id: p._id,
  status: p.status,
  studentId: p.studentId,
  companyId: p.companyId,
  facultyId: p.facultyId,
  startDate: p.startDate || null,
  endDate: p.endDate || null,
  terminateReason: p.terminateReason || null,
});

// PATCH /coordinator/ojt/:id
//   extend    -> Ongoing only, new endDate must be later than the current one
//   terminate -> Ongoing only, reason required, status Terminated (hours kept, no certificate)
//   cancel    -> Assigned only (before the OJT starts), status Cancelled
async function updateOjt(coordinatorId, id, { action, endDate, reason }) {
  const ojt = await model("AssignedOJT").findById(id).lean();
  if (!ojt) throw ApiError.notFound("Placement not found", "OJT_NOT_FOUND");

  const hasPendingRequest = ojt.terminationRequest && ojt.terminationRequest.status === "Pending";
  // A coordinator decision closes the company's pending termination request, if there is one.
  const closeRequest = hasPendingRequest
    ? {
        "terminationRequest.status": "Approved",
        "terminationRequest.decidedOn": new Date(),
        "terminationRequest.decidedByCoordinatorId": coordinatorId,
      }
    : {};

  let from;
  let set;
  let payload;

  if (action === "extend") {
    if (ojt.status !== ST.OJT.ONGOING) {
      throw ApiError.conflict("Only an Ongoing placement can be extended", "INVALID_STATE");
    }
    if (!isRealDate(endDate)) throw ApiError.badRequest("endDate is not a real calendar date", "VALIDATION");
    if (!ojt.endDate || endDate <= ojt.endDate) {
      throw ApiError.badRequest("The new end date must be later than the current end date (" + ojt.endDate + ")", "VALIDATION");
    }
    from = ST.OJT.ONGOING;
    set = { endDate };
    payload = { type: "OjtExtended", message: "The OJT end date was extended to " + endDate + ".", link: "/student/my-ojt" };
  } else if (action === "terminate") {
    if (ojt.status !== ST.OJT.ONGOING) {
      throw ApiError.conflict("Only an Ongoing placement can be terminated", "INVALID_STATE");
    }
    from = ST.OJT.ONGOING;
    set = { status: ST.OJT.TERMINATED, terminateReason: reason, ...closeRequest };
    payload = { type: "OjtTerminated", message: "The OJT was terminated. Reason: " + reason, link: "/student/my-ojt" };
  } else {
    if (ojt.status !== ST.OJT.ASSIGNED) {
      throw ApiError.conflict("Only a placement that has not started can be cancelled", "INVALID_STATE");
    }
    from = ST.OJT.ASSIGNED;
    set = { status: ST.OJT.CANCELLED, ...closeRequest };
    payload = {
      type: "OjtCancelled",
      message: "The OJT was cancelled before it started." + (reason ? " Reason: " + reason : ""),
      link: "/student/my-ojt",
    };
  }

  // Atomic: only succeeds while the placement is still in the expected status.
  const updated = await model("AssignedOJT")
    .findOneAndUpdate({ _id: id, status: from }, { $set: set }, { new: true, strict: false })
    .lean();
  if (!updated) throw ApiError.conflict("Placement was changed by someone else, refresh and try again", "CONFLICT");

  await notifyAll(updated, payload);
  return summary(updated);
}

module.exports = { updateOjt, isRealDate };
