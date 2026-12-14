// Admin: settings, audit log, overrides (reopen company, unlock evaluation) and certificate revoke.
const { Setting, AuditLog, User, Company, CompanyCoordinator, CollegeCoordinator, Evaluation, AssignedOJT, Certificate, Student } = require("../models");
const ST = require("../constants/statuses");
const ApiError = require("../utils/ApiError");
const { auditLog } = require("../utils/auditLog");
const { notify } = require("./notification.service");

const SETTING_FIELDS = ["requiredHours", "dailyMaxHours", "mentorLimit", "passMark", "offerValidityDays", "academicYear"];
const pickSettings = (doc) => Object.fromEntries(SETTING_FIELDS.map((k) => [k, doc ? doc[k] ?? null : null]));

async function getSettings() {
  const doc = await Setting.findById("global").lean();
  if (!doc) throw ApiError.notFound("Settings document is missing", "SETTINGS_MISSING");
  return { ...pickSettings(doc), updatedAt: doc.updatedAt || null };
}

// Affects NEW placements only: existing placements keep the requiredHours they were created with.
async function updateSettings(actor, body) {
  const { reason, ...changes } = body;
  const before = await Setting.findById("global").lean();
  if (!before) throw ApiError.notFound("Settings document is missing", "SETTINGS_MISSING");
  const after = await Setting.findByIdAndUpdate("global", { $set: { ...changes, updatedAt: new Date() } }, { new: true }).lean();
  await auditLog(actor, "UPDATE_SETTINGS", "settings", "global", pickSettings(before), pickSettings(after), reason);
  return { ...pickSettings(after), updatedAt: after.updatedAt };
}

async function auditList({ action, entity, actor, from, to, page, limit }) {
  const filter = {};
  if (action) filter.action = action;
  if (entity) filter.entity = entity;
  if (actor) filter.actorUserId = actor;
  if (from || to) {
    filter.at = {};
    if (from) filter.at.$gte = new Date(`${from}T00:00:00.000Z`);
    if (to) filter.at.$lte = new Date(`${to}T23:59:59.999Z`);
  }
  const [total, rows] = await Promise.all([
    AuditLog.countDocuments(filter),
    AuditLog.find(filter).sort({ at: -1, _id: -1 }).skip((page - 1) * limit).limit(limit).lean(),
  ]);
  const users = await User.find({ _id: { $in: [...new Set(rows.map((r) => r.actorUserId))] } }).select("email").lean();
  const emails = new Map(users.map((u) => [u._id, u.email]));
  const items = rows.map((r) => ({
    id: r._id, at: r.at, actorUserId: r.actorUserId, actorEmail: emails.get(r.actorUserId) || null,
    action: r.action, entity: r.entity, entityId: r.entityId, before: r.before ?? null, after: r.after ?? null, reason: r.reason || null,
  }));
  return { items, page, limit, total, pages: Math.max(1, Math.ceil(total / limit)) };
}

// Rejected company -> Pending again (it can be reviewed once more).
async function reopenCompany(actor, id, { reason }) {
  const company = await Company.findById(id).lean();
  if (!company) throw ApiError.notFound("Company not found");
  if (company.approvalStatus !== ST.COMPANY.REJECTED) throw ApiError.conflict("Only a Rejected company can be re-opened", "NOT_REJECTED");
  const updated = await Company.findOneAndUpdate(
    { _id: id, approvalStatus: ST.COMPANY.REJECTED },
    { $set: { approvalStatus: ST.COMPANY.PENDING, isVerified: false, rejectReason: null } },
    { new: true }
  ).lean();
  if (!updated) throw ApiError.conflict("The company was changed by someone else. Reload and try again.", "CHANGED");
  await auditLog(actor, "REOPEN_COMPANY", "companies", id, { approvalStatus: ST.COMPANY.REJECTED, rejectReason: company.rejectReason || null }, { approvalStatus: ST.COMPANY.PENDING }, reason);
  const coordinators = await CompanyCoordinator.find({ companyId: id }).lean();
  for (const c of coordinators) {
    await notify(c.userId, { type: "CompanyReopened", message: "Your company registration is open for review again.", link: "/company/profile" });
  }
  return { id, approvalStatus: updated.approvalStatus };
}

// Finalized -> Ready, so the coordinator can correct and finalize again (R14 override).
async function unlockEvaluation(actor, ojtId, { reason }) {
  const evaluation = await Evaluation.findOne({ assignedOjtId: ojtId }).lean();
  if (!evaluation) throw ApiError.notFound("Evaluation not found");
  if (evaluation.resultStatus !== ST.RESULT.FINALIZED) throw ApiError.conflict("Only a Finalized evaluation can be unlocked", "NOT_FINALIZED");
  if (await Certificate.exists({ assignedOjtId: ojtId, status: ST.CERT.ISSUED })) {
    throw ApiError.conflict("A certificate was issued for this placement. Revoke it first.", "CERT_ISSUED");
  }
  const updated = await Evaluation.findOneAndUpdate(
    { _id: evaluation._id, resultStatus: ST.RESULT.FINALIZED },
    { $set: { resultStatus: ST.RESULT.READY, finalizedByCoordinatorId: null, finalizedOn: null } },
    { new: true }
  ).lean();
  if (!updated) throw ApiError.conflict("The evaluation was changed by someone else. Reload and try again.", "CHANGED");
  await auditLog(actor, "UNLOCK_EVALUATION", "evaluations", evaluation._id,
    { resultStatus: ST.RESULT.FINALIZED, totalMarks: evaluation.totalMarks }, { resultStatus: ST.RESULT.READY }, reason);
  const coordinators = await CollegeCoordinator.find({}).lean();
  for (const c of coordinators) {
    await notify(c.userId, { type: "ResultUnlocked", message: `The result of placement ${ojtId} was unlocked by the administrator. Please check and finalize again.`, link: "/coordinator/results" });
  }
  return { ojtId, resultStatus: updated.resultStatus };
}

async function revokeCertificate(actor, id, { reason }) {
  const cert = await Certificate.findById(id).lean();
  if (!cert) throw ApiError.notFound("Certificate not found");
  if (cert.status === ST.CERT.REVOKED) throw ApiError.conflict("This certificate is already revoked", "ALREADY_REVOKED");
  const updated = await Certificate.findOneAndUpdate(
    { _id: id, status: ST.CERT.ISSUED },
    { $set: { status: ST.CERT.REVOKED, revokedReason: reason } },
    { new: true }
  ).lean();
  if (!updated) throw ApiError.conflict("The certificate was changed by someone else. Reload and try again.", "CHANGED");
  await auditLog(actor, "REVOKE_CERTIFICATE", "certificates", id, { status: ST.CERT.ISSUED }, { status: ST.CERT.REVOKED }, reason);
  const placement = await AssignedOJT.findById(cert.assignedOjtId).lean();
  const student = placement ? await Student.findById(placement.studentId).lean() : null;
  if (student) {
    await notify(student.userId, { type: "CertificateRevoked", message: `Your certificate ${id} was revoked.`, link: "/student/certificates" });
  }
  return { id, status: updated.status, revokedReason: updated.revokedReason };
}

module.exports = { getSettings, updateSettings, auditList, reopenCompany, unlockEvaluation, revokeCertificate };
