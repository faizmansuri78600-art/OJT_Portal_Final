const Company = require("../models/Company");
const Opportunity = require("../models/OJTOpportunity");
const Application = require("../models/Application");
const AssignedOJT = require("../models/AssignedOJT");
const Attendance = require("../models/Attendance");
const Evaluation = require("../models/Evaluation");
const Certificate = require("../models/Certificate");
const Settings = require("../models/Settings");
const { httpError } = require("./companyProfile.service"); // Step 1

const OPP = ["Draft", "Open", "Closed"];
const APP = ["Applied", "Under Review", "Selected", "Offer Accepted", "Rejected", "Withdrawn", "Offer Declined"];
const OJT = ["Assigned", "Ongoing", "Completed", "Terminated", "Cancelled"];

const tally = (rows, keys) => {
  const out = Object.fromEntries(keys.map((k) => [k, 0]));
  rows.forEach((r) => {
    out[r.status] = (out[r.status] || 0) + 1;
  });
  return out;
};

async function getDashboard(companyId) {
  if (!companyId) throw httpError(403, "NO_COMPANY", "No company linked to this account");

  const [company, opps, placements, settings] = await Promise.all([
    Company.findById(companyId).select("companyName approvalStatus").lean(),
    Opportunity.find({ companyId }).select("status").lean(),
    AssignedOJT.find({ companyId }).select("status").lean(),
    Settings.findById("global").lean(),
  ]);
  if (!company) throw httpError(404, "COMPANY_NOT_FOUND", "Company not found");

  const oppIds = opps.map((o) => o._id);
  const placementIds = placements.map((p) => p._id);
  const completedIds = placements.filter((p) => p.status === "Completed").map((p) => p._id);
  const passMark = settings?.passMark ?? 40;

  const [appRows, pendingAttendance, finalized] = await Promise.all([
    oppIds.length
      ? Application.aggregate([
          { $match: { opportunityId: { $in: oppIds } } },
          { $group: { _id: "$status", count: { $sum: 1 } } },
        ])
      : [],
    placementIds.length
      ? Attendance.countDocuments({ assignedOjtId: { $in: placementIds }, approvalStatus: "Pending" })
      : 0,
    completedIds.length
      ? Evaluation.find({
          assignedOjtId: { $in: completedIds },
          resultStatus: "Finalized",
          totalMarks: { $gte: passMark },
        })
          .select("assignedOjtId")
          .lean()
      : [],
  ]);

  const applicantsByStatus = Object.fromEntries(APP.map((s) => [s, 0]));
  appRows.forEach((r) => {
    applicantsByStatus[r._id] = r.count;
  });

  let certificatesToIssue = 0;
  if (finalized.length) {
    const issued = await Certificate.find({ assignedOjtId: { $in: finalized.map((e) => e.assignedOjtId) } })
      .select("assignedOjtId")
      .lean();
    const issuedSet = new Set(issued.map((c) => c.assignedOjtId));
    certificatesToIssue = finalized.filter((e) => !issuedSet.has(e.assignedOjtId)).length;
  }

  const placementsByStatus = tally(placements, OJT);

  return {
    company: { id: company._id, name: company.companyName, approvalStatus: company.approvalStatus },
    applicants: appRows.reduce((sum, r) => sum + r.count, 0),
    applicantsByStatus,
    opportunitiesByStatus: tally(opps, OPP),
    placementsByStatus,
    ongoingStudents: placementsByStatus.Ongoing,
    pendingAttendance,
    certificatesToIssue,
  };
}

module.exports = { getDashboard };
