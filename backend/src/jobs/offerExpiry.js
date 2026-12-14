// Runs every hour. Rule R6: applications with status "Selected" and offerExpiresOn < todayIST
// become "Offer Declined"; the company and the student are notified.
// The seat is not filled yet at Selected, so nothing has to be released.
const { Application, OJTOpportunity, CompanyCoordinator, Student } = require("../models");
const ST = require("../constants/statuses");
const { todayIST } = require("../utils/dates");
const { notify } = require("../services/notification.service");

async function runOfferExpiry() {
  const today = todayIST();
  const due = await Application.find({ status: ST.APP.SELECTED, offerExpiresOn: { $ne: null, $lt: today } }).lean();
  let expired = 0;
  for (const app of due) {
    // expected current status in the filter: two runs can never expire the same offer twice
    const done = await Application.findOneAndUpdate(
      { _id: app._id, status: ST.APP.SELECTED },
      { $set: { status: ST.APP.OFFER_DECLINED } }
    );
    if (!done) continue;
    expired += 1;
    const opp = await OJTOpportunity.findById(app.opportunityId).lean();
    const student = await Student.findById(app.studentId).lean();
    if (student) {
      await notify(student.userId, {
        type: "OfferExpired",
        message: `Your offer${opp ? " for " + opp.title : ""} expired because it was not answered in time.`,
        link: "/student/applications",
      });
    }
    if (opp) {
      const coordinators = await CompanyCoordinator.find({ companyId: opp.companyId }).lean();
      for (const c of coordinators) {
        await notify(c.userId, {
          type: "OfferExpired",
          message: `The offer to ${student ? student.name : "a student"} for ${opp.title} expired (Offer Declined).`,
          link: "/company/applications",
        });
      }
    }
  }
  return { expired };
}

module.exports = { runOfferExpiry };
