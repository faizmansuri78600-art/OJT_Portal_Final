const { OJTOpportunity: Opportunity, Application, Company } = require("../models");
const idModule = require("../utils/nextId");
const { httpError } = require("./companyProfile.service"); // from Step 1

const nextId = idModule.nextId || idModule;

// Model stores skillsRequired as ONE string ("React, Node.js"), like the seed data. The validator gives an array.
const skillsToString = (data) =>
  Array.isArray(data.skillsRequired) ? { ...data, skillsRequired: data.skillsRequired.join(", ") } : data;

const todayIST = () => new Date(Date.now() + 5.5 * 60 * 60 * 1000).toISOString().slice(0, 10);

function assertValidFutureDate(lastDate) {
  const d = new Date(`${lastDate}T00:00:00Z`);
  if (Number.isNaN(d.getTime()) || d.toISOString().slice(0, 10) !== lastDate) {
    throw httpError(400, "VALIDATION_ERROR", "lastDate is not a valid date");
  }
  if (lastDate < todayIST()) {
    throw httpError(400, "VALIDATION_ERROR", "lastDate cannot be in the past");
  }
}

// R7 / S07: only Approved companies may write. 403 from the API, not only a hidden button.
async function requireApproved(companyId) {
  if (!companyId) throw httpError(403, "NO_COMPANY", "No company linked to this account");
  const company = await Company.findById(companyId).select("approvalStatus").lean();
  if (!company || company.approvalStatus !== "Approved") {
    throw httpError(403, "COMPANY_NOT_APPROVED", "Your company is not approved to manage opportunities");
  }
}

async function listOwn(companyId, { status, page, limit }) {
  if (!companyId) throw httpError(403, "NO_COMPANY", "No company linked to this account");
  const filter = { companyId };
  if (status) filter.status = status;

  const [items, total] = await Promise.all([
    Opportunity.find(filter)
      .sort({ postedOn: -1, _id: -1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .lean(),
    Opportunity.countDocuments(filter),
  ]);

  const counts = await Application.aggregate([
    { $match: { opportunityId: { $in: items.map((o) => o._id) } } },
    { $group: { _id: "$opportunityId", applicants: { $sum: 1 } } },
  ]);
  const byId = new Map(counts.map((c) => [c._id, c.applicants]));

  return {
    items: items.map((o) => ({ ...o, applicantCount: byId.get(o._id) || 0 })),
    page,
    limit,
    total,
  };
}

async function create(companyId, profileId, data) {
  await requireApproved(companyId);
  assertValidFutureDate(data.lastDate);

  const doc = {
    ...skillsToString(data),
    _id: await nextId("ojtopportunities"),
    companyId,
    createdByCoordinatorId: profileId,
    seatsFilled: 0,
    postedOn: todayIST(),
  };
  const created = await Opportunity.create(doc);
  return created.toObject();
}

async function update(companyId, id, data) {
  await requireApproved(companyId);
  if (data.lastDate) assertValidFutureDate(data.lastDate);

  const filter = { _id: id, companyId };
  if (data.seats !== undefined) filter.seatsFilled = { $lte: data.seats }; // S17, atomic

  const updated = await Opportunity.findOneAndUpdate(
    filter,
    { $set: skillsToString(data) },
    { new: true, runValidators: true }
  ).lean();
  if (updated) return updated;

  const existing = await Opportunity.findOne({ _id: id, companyId }).select("seatsFilled").lean();
  if (!existing) throw httpError(404, "OPPORTUNITY_NOT_FOUND", "Opportunity not found");
  throw httpError(400, "SEATS_BELOW_FILLED", `Seats cannot be reduced below seats already filled (${existing.seatsFilled})`);
}

async function publish(companyId, id) {
  await requireApproved(companyId);
  const existing = await Opportunity.findOne({ _id: id, companyId }).lean();
  if (!existing) throw httpError(404, "OPPORTUNITY_NOT_FOUND", "Opportunity not found");
  if (existing.status !== "Draft") {
    throw httpError(409, "INVALID_STATUS", "Only a Draft opportunity can be published");
  }
  assertValidFutureDate(existing.lastDate);

  const updated = await Opportunity.findOneAndUpdate(
    { _id: id, companyId, status: "Draft" },
    { $set: { status: "Open" } },
    { new: true }
  ).lean();
  if (!updated) throw httpError(409, "INVALID_STATUS", "Only a Draft opportunity can be published");
  return updated;
}

// Closing stops NEW applications only. Existing applications are untouched (S19).
async function close(companyId, id) {
  await requireApproved(companyId);
  const updated = await Opportunity.findOneAndUpdate(
    { _id: id, companyId, status: "Open" },
    { $set: { status: "Closed" } },
    { new: true }
  ).lean();
  if (updated) return updated;

  const existing = await Opportunity.findOne({ _id: id, companyId }).select("status").lean();
  if (!existing) throw httpError(404, "OPPORTUNITY_NOT_FOUND", "Opportunity not found");
  throw httpError(409, "INVALID_STATUS", "Only an Open opportunity can be closed");
}

module.exports = { listOwn, create, update, publish, close };
