const Company = require("../models/Company");
const CompanyCoordinator = require("../models/CompanyCoordinator");
const User = require("../models/User");

// Replace with imports from constants/statuses.js if your starter exports them.
const APPROVAL = { PENDING: "Pending", APPROVED: "Approved", REJECTED: "Rejected" };
const USER_ACTIVE = "Active";

function httpError(status, code, message) {
  const err = new Error(message);
  err.status = status;
  err.statusCode = status;
  err.code = code;
  err.expose = true;
  return err;
}

async function getMyCompany(companyId, profileId) {
  if (!companyId) throw httpError(403, "NO_COMPANY", "No company linked to this account");
  const [company, coordinator] = await Promise.all([
    Company.findById(companyId).lean(),
    CompanyCoordinator.findById(profileId).lean(),
  ]);
  if (!company) throw httpError(404, "COMPANY_NOT_FOUND", "Company not found");
  return { company, coordinator };
}

async function updateMyCompany(companyId, data, file) {
  if (!companyId) throw httpError(403, "NO_COMPANY", "No company linked to this account");
  const company = await Company.findById(companyId).lean();
  if (!company) throw httpError(404, "COMPANY_NOT_FOUND", "Company not found");

  // Approved: normal edit. Rejected: edit and resubmit (S08). Pending / Suspended: read-only.
  if (![APPROVAL.APPROVED, APPROVAL.REJECTED].includes(company.approvalStatus)) {
    throw httpError(403, "COMPANY_NOT_EDITABLE", "Company profile cannot be edited in its current status");
  }

  const update = { $set: { ...data } };
  if (file) update.$set.logoUrl = file.path.replace(/\\/g, "/");

  if (company.approvalStatus === APPROVAL.REJECTED) {
    update.$set.approvalStatus = APPROVAL.PENDING;
    update.$set.isVerified = false;
    update.$unset = { rejectReason: "" };
  }

  return Company.findByIdAndUpdate(companyId, update, { new: true, runValidators: true }).lean();
}

async function listColleagues(companyId) {
  if (!companyId) throw httpError(403, "NO_COMPANY", "No company linked to this account");
  const coordinators = await CompanyCoordinator.find({ companyId }).lean();
  const users = await User.find({ _id: { $in: coordinators.map((c) => c.userId) } })
    .select("email status")
    .lean();
  const byId = new Map(users.map((u) => [u._id, u]));

  return coordinators
    .filter((c) => byId.get(c.userId)?.status === USER_ACTIVE)
    .map((c) => ({
      id: c._id,
      name: c.name,
      designation: c.designation,
      email: byId.get(c.userId).email,
    }));
}

module.exports = { getMyCompany, updateMyCompany, listColleagues, httpError };
