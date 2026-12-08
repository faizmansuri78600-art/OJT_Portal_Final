const Application = require("../models/Application");
const Opportunity = require("../models/OJTOpportunity");
const Student = require("../models/Student");
const Company = require("../models/Company");
const Settings = require("../models/Settings");
const notifyModule = require("./notification.service");
const { httpError } = require("./companyProfile.service"); // from Step 1

const notify = notifyModule.notify || notifyModule;

const IST_OFFSET_MS = 5.5 * 60 * 60 * 1000;
const dayIST = (plusDays = 0) =>
  new Date(Date.now() + IST_OFFSET_MS + plusDays * 86400000).toISOString().slice(0, 10);

// Allowed moves made by the company, and the statuses each move may start from.
const TRANSITIONS = {
  "Under Review": ["Applied"],
  Selected: ["Under Review"],
  Rejected: ["Applied", "Under Review"],
};

async function requireApproved(companyId) {
  if (!companyId) throw httpError(403, "NO_COMPANY", "No company linked to this account");
  const company = await Company.findById(companyId).select("approvalStatus").lean();
  if (!company || company.approvalStatus !== "Approved") {
    throw httpError(403, "COMPANY_NOT_APPROVED", "Your company is not approved to manage applications");
  }
}

// ONE place to adjust if notify() in notification.service.js has a different signature.
async function sendNotification(userId, message, link = "/student/applications") {
  await notify(userId, message, { type: "application", link });
}

async function listOwn(companyId, { opportunityId, status, page, limit }) {
  if (!companyId) throw httpError(403, "NO_COMPANY", "No company linked to this account");

  const opps = await Opportunity.find({ companyId }).select("title seats seatsFilled status").lean();
  const oppById = new Map(opps.map((o) => [o._id, o]));
  const empty = { items: [], page, limit, total: 0 };

  let ids = opps.map((o) => o._id);
  if (opportunityId) {
    if (!oppById.has(opportunityId)) return empty; // not this company's opportunity
    ids = [opportunityId];
  }
  if (ids.length === 0) return empty;

  const filter = { opportunityId: { $in: ids } };
  if (status) filter.status = status;

  const [apps, total] = await Promise.all([
    Application.find(filter)
      .sort({ appliedOn: -1, _id: -1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .lean(),
    Application.countDocuments(filter),
  ]);

  const students = await Student.find({ _id: { $in: apps.map((a) => a.studentId) } })
    .select("name rollNumber department year cgpa")
    .lean();
  const stuById = new Map(students.map((s) => [s._id, s]));

  return {
    items: apps.map((a) => ({
      ...a,
      student: stuById.get(a.studentId) || null,
      opportunity: oppById.get(a.opportunityId) || null,
    })),
    page,
    limit,
    total,
  };
}

async function getOwn(companyId, id) {
  if (!companyId) throw httpError(403, "NO_COMPANY", "No company linked to this account");
  const app = await Application.findById(id).lean();
  if (!app) throw httpError(404, "APPLICATION_NOT_FOUND", "Application not found");

  const opportunity = await Opportunity.findOne({ _id: app.opportunityId, companyId })
    .select("title seats seatsFilled status lastDate")
    .lean();
  if (!opportunity) throw httpError(404, "APPLICATION_NOT_FOUND", "Application not found");

  const student = await Student.findById(app.studentId)
    .select("name rollNumber department year cgpa phone skills resumeUrl")
    .lean();

  return { ...app, student, opportunity };
}

async function changeStatus(companyId, id, { status, reason }) {
  await requireApproved(companyId);
  const app = await getOwn(companyId, id); // ownership check: 404 for another company's application

  const allowedFrom = TRANSITIONS[status];
  if (!allowedFrom.includes(app.status)) {
    throw httpError(409, "INVALID_TRANSITION", `Cannot move an application from "${app.status}" to "${status}"`);
  }

  const set = { status, reviewedOn: dayIST() };
  let offerExpiresOn = null;

  if (status === "Selected") {
    // S20: blocked when seats are full
    if (app.opportunity.seatsFilled >= app.opportunity.seats) {
      throw httpError(409, "SEATS_FULL", "All seats of this opportunity are already filled");
    }
    const settings = await Settings.findById("global").lean();
    offerExpiresOn = dayIST(settings?.offerValidityDays || 7);
    set.offerExpiresOn = offerExpiresOn;
  }
  if (status === "Rejected") set.rejectReason = reason;

  // Atomic: only applies if the status is still one of the allowed starting statuses.
  const updated = await Application.findOneAndUpdate(
    { _id: id, status: { $in: allowedFrom } },
    { $set: set },
    { new: true }
  ).lean();
  if (!updated) throw httpError(409, "INVALID_TRANSITION", "Application status has already changed");

  const student = await Student.findById(app.studentId).select("userId").lean();
  if (student) {
    const title = app.opportunity.title;
    const messages = {
      "Under Review": `Your application for "${title}" is now under review.`,
      Selected: `You are selected for "${title}". Accept the offer before ${offerExpiresOn}.`,
      Rejected: `Your application for "${title}" was not selected. Reason: ${reason}`,
    };
    await sendNotification(student.userId, messages[status]);
  }

  return updated;
}

module.exports = { listOwn, getOwn, changeStatus };
