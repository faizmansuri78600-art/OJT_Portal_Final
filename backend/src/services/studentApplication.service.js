const { Student, OJTOpportunity, Application, AssignedOJT, Company, CompanyCoordinator } = require("../models");
const ApiError = require("../utils/ApiError");
const ST = require("../constants/statuses");
const nextId = require("../utils/nextId");
const logger = require("../utils/logger");
const { todayIST } = require("../utils/dates");
const { notify } = require("./notification.service");
const { REQUIRED_FOR_APPLY } = require("./studentProfile.service");

const isMissing = (student, field) => {
  const value = student[field];
  if (Array.isArray(value)) return value.length === 0;
  return value === undefined || value === null || value === "";
};

// Pure function. Returns EVERY reason that blocks applying, in the order the server checks them.
// POST /applications throws the first one; the details page shows all of them (S10 to S13, R3 to R5).
function evaluateEligibility({ student, opportunity, company, existingApplication, hasActivePlacement, today }) {
  const reasons = [];
  const add = (status, code, message) => reasons.push({ status, code, message });

  if (student.verificationStatus !== ST.STUDENT.VERIFIED) {
    add(403, "STUDENT_NOT_VERIFIED", "Profile awaiting verification by the Coordinator");
  }
  if (isMissing(student, "resumeUrl")) {
    add(400, "RESUME_REQUIRED", "Upload your resume in My Profile before applying");
  }
  const missing = REQUIRED_FOR_APPLY.filter((f) => f !== "resumeUrl" && isMissing(student, f));
  if (missing.length) {
    add(400, "PROFILE_INCOMPLETE", `Complete your profile first. Missing: ${missing.join(", ")}`);
  }
  if (opportunity.status !== ST.OPP.OPEN || !company || company.approvalStatus !== ST.COMPANY.APPROVED) {
    add(409, "OPPORTUNITY_CLOSED", "This opportunity is not open for applications");
  }
  if (opportunity.lastDate && opportunity.lastDate < today) {
    add(409, "DEADLINE_PASSED", "The last date to apply has passed");
  }
  if (opportunity.seatsFilled >= opportunity.seats) {
    add(409, "OPPORTUNITY_FULL", "All seats are filled");
  }
  if (existingApplication) {
    add(409, "ALREADY_APPLIED", `You have already applied to this opportunity (status: ${existingApplication.status})`);
  }
  if (hasActivePlacement) {
    add(409, "ACTIVE_OJT", "You already have an active OJT or an accepted offer");
  }
  return reasons;
}

// Active = an Assigned/Ongoing placement, or an accepted offer still waiting for its placement (mentor assignment).
// An Offer Accepted application whose placement is already Completed/Terminated/Cancelled does not count.
async function studentHasActivePlacement(studentId, session) {
  const sess = session || null;
  if (await AssignedOJT.exists({ studentId, status: { $in: ST.ACTIVE_OJT } }).session(sess)) return true;

  const accepted = await Application.find({ studentId, status: ST.APP.OFFER_ACCEPTED }).select("_id").session(sess).lean();
  if (!accepted.length) return false;
  const placements = await AssignedOJT.find({ applicationId: { $in: accepted.map((a) => a._id) } })
    .select("applicationId")
    .session(sess)
    .lean();
  const withPlacement = new Set(placements.map((p) => p.applicationId));
  return accepted.some((a) => !withPlacement.has(a._id));
}

async function loadStudent(profileId) {
  if (!profileId) throw ApiError.notFound("Student profile not found", "STUDENT_NOT_FOUND");
  const student = await Student.findById(profileId).lean();
  if (!student) throw ApiError.notFound("Student profile not found", "STUDENT_NOT_FOUND");
  return student;
}

// Used by the details page: what is the apply situation for this student and opportunity?
async function applyStatusFor(profileId, opportunity, company) {
  const student = await loadStudent(profileId);
  const [existingApplication, hasActivePlacement] = await Promise.all([
    Application.findOne({ studentId: profileId, opportunityId: opportunity._id }).lean(),
    studentHasActivePlacement(profileId),
  ]);
  const reasons = evaluateEligibility({
    student, opportunity, company, existingApplication, hasActivePlacement, today: todayIST(),
  });
  return {
    canApply: reasons.length === 0,
    reasons: reasons.map(({ code, message }) => ({ code, message })),
    myApplication: existingApplication
      ? { id: existingApplication._id, status: existingApplication.status }
      : null,
  };
}

async function notifyCompany(opportunity, student) {
  try {
    const coordinators = await CompanyCoordinator.find({ companyId: opportunity.companyId }).select("userId").lean();
    await Promise.all(
      coordinators.map((c) =>
        notify(c.userId, {
          type: "NewApplicant",
          message: `${student.name} applied for ${opportunity.title}.`,
          link: "/company/applications",
        })
      )
    );
  } catch (err) {
    // The application is already saved; a failed notification must not undo it.
    logger.error("NewApplicant notification failed", err.message);
  }
}

async function applyToOpportunity(profileId, { opportunityId, coverNote }) {
  const student = await loadStudent(profileId);

  const opportunity = await OJTOpportunity.findById(opportunityId).lean();
  // Draft posts do not exist for students.
  if (!opportunity || opportunity.status === ST.OPP.DRAFT) {
    throw ApiError.notFound("Opportunity not found", "OPPORTUNITY_NOT_FOUND");
  }
  const company = await Company.findById(opportunity.companyId).select("approvalStatus").lean();

  const [existingApplication, hasActivePlacement] = await Promise.all([
    Application.findOne({ studentId: profileId, opportunityId }).lean(),
    studentHasActivePlacement(profileId),
  ]);

  const reasons = evaluateEligibility({
    student, opportunity, company, existingApplication, hasActivePlacement, today: todayIST(),
  });
  if (reasons.length) throw new ApiError(reasons[0].status, reasons[0].message, reasons[0].code);

  let created;
  try {
    created = await Application.create({
      _id: await nextId("applications"),
      studentId: profileId,
      opportunityId,
      status: ST.APP.APPLIED,
      appliedOn: todayIST(),
      reviewedOn: null,
      coverNote: coverNote ? coverNote : null,
      offerExpiresOn: null,
      rejectReason: null,
    });
  } catch (err) {
    // Two clicks at the same time: the unique index (studentId, opportunityId) wins (R4, S12).
    if (err && err.code === 11000) throw ApiError.conflict("You have already applied to this opportunity", "ALREADY_APPLIED");
    throw err;
  }

  await notifyCompany(opportunity, student);

  return {
    id: created._id,
    opportunityId,
    status: created.status,
    appliedOn: created.appliedOn,
    coverNote: created.coverNote,
  };
}

function toApplicationItem(app, opportunity, company, today) {
  const expired = app.status === ST.APP.SELECTED && Boolean(app.offerExpiresOn) && app.offerExpiresOn < today;
  return {
    id: app._id,
    status: app.status,
    appliedOn: app.appliedOn,
    reviewedOn: app.reviewedOn || null,
    coverNote: app.coverNote || null,
    offerExpiresOn: app.offerExpiresOn || null,
    offerExpired: expired,
    rejectReason: app.status === ST.APP.REJECTED ? app.rejectReason || null : null,
    canWithdraw: app.status === ST.APP.APPLIED || app.status === ST.APP.UNDER_REVIEW,
    canRespond: app.status === ST.APP.SELECTED && !expired,
    opportunity: opportunity
      ? {
          id: opportunity._id,
          title: opportunity.title,
          location: opportunity.location || null,
          mode: opportunity.mode || null,
          duration: opportunity.duration || null,
          status: opportunity.status,
        }
      : null,
    company: company ? { id: company._id, name: company.companyName } : null,
  };
}

async function listMine(profileId, { status, page, limit }) {
  if (!profileId) throw ApiError.notFound("Student profile not found", "STUDENT_NOT_FOUND");
  const filter = { studentId: profileId };
  if (status) filter.status = status;

  const [apps, total] = await Promise.all([
    Application.find(filter).sort({ appliedOn: -1, _id: -1 }).skip((page - 1) * limit).limit(limit).lean(),
    Application.countDocuments(filter),
  ]);

  const opportunities = await OJTOpportunity.find({ _id: { $in: apps.map((a) => a.opportunityId) } }).lean();
  const companies = await Company.find({ _id: { $in: opportunities.map((o) => o.companyId) } }).select("companyName").lean();
  const oppById = new Map(opportunities.map((o) => [o._id, o]));
  const companyById = new Map(companies.map((c) => [c._id, c]));
  const today = todayIST();

  return {
    items: apps.map((a) => {
      const opp = oppById.get(a.opportunityId);
      return toApplicationItem(a, opp, opp ? companyById.get(opp.companyId) : null, today);
    }),
    page,
    limit,
    total,
  };
}

module.exports = {
  evaluateEligibility,
  studentHasActivePlacement,
  applyStatusFor,
  applyToOpportunity,
  listMine,
};
