const { Student, OJTOpportunity, Application, Company, CompanyCoordinator, CollegeCoordinator } = require("../models");
const ApiError = require("../utils/ApiError");
const ST = require("../constants/statuses");
const { todayIST } = require("../utils/dates");
const { notify } = require("./notification.service");
const { runInTransaction } = require("./studentShared");
const { studentHasActivePlacement } = require("./studentApplication.service");

const OPEN_STATUSES = [ST.APP.APPLIED, ST.APP.UNDER_REVIEW, ST.APP.SELECTED];

function notFoundApplication() {
  return ApiError.notFound("Application not found", "APPLICATION_NOT_FOUND");
}

// Ownership: the application must belong to the student in the token. 404 (not 403) for anyone else's (S38).
async function loadOwn(profileId, id, session) {
  if (!profileId) throw ApiError.notFound("Student profile not found", "STUDENT_NOT_FOUND");
  const app = await Application.findOne({ _id: id, studentId: profileId }).session(session || null).lean();
  if (!app) throw notFoundApplication();
  return app;
}

// ---------- PATCH /applications/:id/withdraw ----------

async function withdrawApplication(profileId, id) {
  const updated = await Application.findOneAndUpdate(
    { _id: id, studentId: profileId, status: { $in: [ST.APP.APPLIED, ST.APP.UNDER_REVIEW] } },
    { $set: { status: ST.APP.WITHDRAWN } },
    { new: true }
  ).lean();
  if (updated) return { id: updated._id, status: updated.status };

  const current = await loadOwn(profileId, id); // 404 if it is not theirs
  if (current.status === ST.APP.SELECTED) {
    throw ApiError.conflict("An offer was made. Decline the offer instead of withdrawing", "USE_DECLINE"); // S14
  }
  throw ApiError.conflict(`An application with status "${current.status}" cannot be withdrawn`, "INVALID_STATUS");
}

// ---------- PATCH /applications/:id/respond ----------

function assertOfferIsOpen(app, today) {
  if (app.status !== ST.APP.SELECTED) {
    throw ApiError.conflict(`Only a Selected application can be answered (status: ${app.status})`, "INVALID_STATUS");
  }
  if (!app.offerExpiresOn || app.offerExpiresOn < today) {
    throw ApiError.conflict("This offer has expired", "OFFER_EXPIRED");
  }
}

async function companyUserIds(companyId, session) {
  const rows = await CompanyCoordinator.find({ companyId }).select("userId").session(session).lean();
  return rows.map((r) => r.userId);
}

// Notifications run one after the other: a transaction cannot run operations in parallel.
async function notifyAll(userIds, payload, session) {
  for (const userId of userIds) {
    await notify(userId, payload, session);
  }
}

async function declineOffer(profileId, id, today) {
  return runInTransaction(async (session) => {
    const app = await loadOwn(profileId, id, session);
    assertOfferIsOpen(app, today);

    const updated = await Application.findOneAndUpdate(
      { _id: id, studentId: profileId, status: ST.APP.SELECTED, offerExpiresOn: { $gte: today } },
      { $set: { status: ST.APP.OFFER_DECLINED } },
      { new: true, session }
    ).lean();
    if (!updated) throw ApiError.conflict("The offer is no longer available", "INVALID_STATUS");

    const student = await Student.findById(profileId).select("name").session(session).lean();
    const opp = await OJTOpportunity.findById(app.opportunityId).select("title companyId").session(session).lean();
    await notifyAll(
      await companyUserIds(opp.companyId, session),
      { type: "OfferDeclined", message: `${student.name} declined the offer for ${opp.title}.`, link: "/company/applications" },
      session
    );
    return { id: updated._id, status: updated.status };
  });
}

// ACCEPT is one transaction (R5, S15). The order matters: the guarded writes come first and the seat claim last,
// so when the seat is gone (SEATS_FULL) the status changes above it are rolled back and the offer stays Selected.
async function acceptOffer(profileId, id, today) {
  return runInTransaction(async (session) => {
    const app = await loadOwn(profileId, id, session);
    assertOfferIsOpen(app, today);

    // One active OJT only: accepted offers waiting for a mentor count as active.
    if (await studentHasActivePlacement(profileId, session)) {
      throw ApiError.conflict("You already have an active OJT or an accepted offer", "ACTIVE_OJT");
    }

    const opp = await OJTOpportunity.findById(app.opportunityId).session(session).lean();
    const company = opp ? await Company.findById(opp.companyId).select("companyName approvalStatus").session(session).lean() : null;
    if (!opp || !company || company.approvalStatus !== ST.COMPANY.APPROVED) {
      throw ApiError.conflict("This company is not approved to take students right now", "COMPANY_NOT_APPROVED");
    }

    // 1) this application -> Offer Accepted (atomic: only if it is still Selected and not expired)
    const accepted = await Application.findOneAndUpdate(
      { _id: id, studentId: profileId, status: ST.APP.SELECTED, offerExpiresOn: { $gte: today } },
      { $set: { status: ST.APP.OFFER_ACCEPTED } },
      { new: true, session }
    ).lean();
    if (!accepted) throw ApiError.conflict("The offer is no longer available", "INVALID_STATUS");

    // 2) every other open application: Applied / Under Review -> Withdrawn, Selected -> Offer Declined
    const others = await Application.find({ studentId: profileId, _id: { $ne: id }, status: { $in: OPEN_STATUSES } })
      .session(session)
      .lean();
    const toWithdraw = others.filter((a) => a.status !== ST.APP.SELECTED).map((a) => a._id);
    const toDecline = others.filter((a) => a.status === ST.APP.SELECTED).map((a) => a._id);
    if (toWithdraw.length) {
      await Application.updateMany({ _id: { $in: toWithdraw } }, { $set: { status: ST.APP.WITHDRAWN } }, { session });
    }
    if (toDecline.length) {
      await Application.updateMany({ _id: { $in: toDecline } }, { $set: { status: ST.APP.OFFER_DECLINED } }, { session });
    }

    // 3) seat: seatsFilled + 1, never above seats (R8)
    const seat = await OJTOpportunity.findOneAndUpdate(
      { _id: opp._id, seatsFilled: { $lt: opp.seats } },
      { $inc: { seatsFilled: 1 } },
      { new: true, session }
    ).lean();
    if (!seat) throw ApiError.conflict("All seats of this opportunity are filled", "SEATS_FULL");

    // 4) notifications (same transaction)
    const student = await Student.findById(profileId).select("name").session(session).lean();
    const otherOpps = others.length
      ? await OJTOpportunity.find({ _id: { $in: others.map((a) => a.opportunityId) } }).select("title companyId").session(session).lean()
      : [];
    const oppById = new Map(otherOpps.map((o) => [o._id, o]));

    await notifyAll(
      await companyUserIds(opp.companyId, session),
      { type: "OfferAccepted", message: `${student.name} accepted the offer for ${opp.title}.`, link: "/company/students" },
      session
    );
    const coordinators = await CollegeCoordinator.find({}).select("userId").session(session).lean();
    await notifyAll(
      coordinators.map((c) => c.userId),
      { type: "AssignMentor", message: `${student.name} accepted an offer from ${company.companyName}. Assign a mentor.`, link: "/coordinator/mentors" },
      session
    );
    for (const other of others) {
      const otherOpp = oppById.get(other.opportunityId);
      if (!otherOpp) continue;
      const wasOffer = other.status === ST.APP.SELECTED;
      await notifyAll(
        await companyUserIds(otherOpp.companyId, session),
        wasOffer
          ? { type: "OfferDeclined", message: `${student.name} accepted another offer, so the offer for ${otherOpp.title} was declined.`, link: "/company/applications" }
          : { type: "ApplicationWithdrawn", message: `${student.name} withdrew the application for ${otherOpp.title} (accepted another offer).`, link: "/company/applications" },
        session
      );
    }

    return {
      id: accepted._id,
      status: accepted.status,
      nextStep: "Waiting for the Coordinator to assign a mentor",
      closedApplications: [
        ...toWithdraw.map((x) => ({ id: x, status: ST.APP.WITHDRAWN })),
        ...toDecline.map((x) => ({ id: x, status: ST.APP.OFFER_DECLINED })),
      ],
    };
  });
}

async function respondToOffer(profileId, id, action) {
  if (!profileId) throw ApiError.notFound("Student profile not found", "STUDENT_NOT_FOUND");
  const today = todayIST();
  return action === "accept" ? acceptOffer(profileId, id, today) : declineOffer(profileId, id, today);
}

module.exports = { withdrawApplication, respondToOffer };
