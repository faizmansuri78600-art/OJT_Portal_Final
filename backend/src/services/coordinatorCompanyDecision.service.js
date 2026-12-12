const mongoose = require("mongoose");
const ApiError = require("../utils/ApiError");
const ST = require("../constants/statuses");
const { notify } = require("./notification.service");
const { sendMail } = require("../utils/mailer");
const logger = require("../utils/logger");

const model = (name) => mongoose.model(name);
const C = ST.COMPANY;

// decision -> which current statuses it may start from, and what it changes.
const RULES = {
  // Pending -> Approved, or Suspended -> Approved (re-activate)
  Approve: { from: [C.PENDING, C.SUSPENDED], to: C.APPROVED },
  // Pending -> Rejected (reason required)
  Reject: { from: [C.PENDING], to: C.REJECTED },
  // Approved -> Suspended
  Suspend: { from: [C.APPROVED], to: C.SUSPENDED },
};

function buildUpdate(decision, coordinatorId, reason) {
  if (decision === "Approve") {
    return {
      approvalStatus: C.APPROVED,
      isVerified: true,
      approvedOn: new Date(),
      verifiedByCoordinatorId: coordinatorId,
      rejectReason: null,
    };
  }
  if (decision === "Reject") {
    return {
      approvalStatus: C.REJECTED,
      isVerified: false,
      approvedOn: null,
      verifiedByCoordinatorId: null,
      rejectReason: reason,
    };
  }
  return { approvalStatus: C.SUSPENDED, isVerified: false };
}

function buildMessage(decision, reason) {
  if (decision === "Approve") return "Your company has been approved. You can now post OJT opportunities.";
  if (decision === "Reject") return "Your company registration was rejected: " + reason;
  return "Your company has been suspended." + (reason ? " Reason: " + reason : "");
}

// Approve / Reject / Suspend a company. coordinatorId comes from the token, never from the body.
// Idempotent: the update only succeeds if the company is still in an allowed status,
// so when two coordinators click at the same time the second one gets 409 "already processed".
async function decideCompany(coordinatorId, companyId, { decision, reason }) {
  const company = await model("Company").findById(companyId).lean();
  if (!company) throw ApiError.notFound("Company not found", "COMPANY_NOT_FOUND");

  const rule = RULES[decision];
  const updated = await model("Company")
    .findOneAndUpdate(
      { _id: companyId, approvalStatus: { $in: rule.from } },
      { $set: buildUpdate(decision, coordinatorId, reason) },
      { new: true }
    )
    .lean();

  if (!updated) {
    const current = await model("Company").findById(companyId).select("approvalStatus").lean();
    if (current.approvalStatus === rule.to) {
      throw ApiError.conflict("Company already processed", "ALREADY_PROCESSED");
    }
    throw ApiError.conflict(
      "Cannot " + decision.toLowerCase() + " a company that is " + current.approvalStatus,
      "INVALID_STATE"
    );
  }

  const message = buildMessage(decision, reason);
  const contacts = await model("CompanyCoordinator").find({ companyId }).lean();
  for (const contact of contacts) {
    await notify(contact.userId, {
      type: "Company" + rule.to,
      message,
      link: "/company/dashboard",
    });
  }

  // Email is best effort: a mail failure must not undo the decision.
  try {
    const users = await model("User")
      .find({ _id: { $in: contacts.map((c) => c.userId) } })
      .select("email")
      .lean();
    for (const u of users) {
      await sendMail({ to: u.email, subject: "OJT portal: your company is " + rule.to, text: message });
    }
  } catch (err) {
    logger.error("company decision mail failed", err);
  }

  return {
    id: updated._id,
    companyName: updated.companyName,
    approvalStatus: updated.approvalStatus,
    isVerified: updated.isVerified,
    rejectReason: updated.rejectReason || null,
    approvedOn: updated.approvedOn || null,
  };
}

module.exports = { decideCompany };
