const mongoose = require("mongoose");
const ST = require("../constants/statuses");

const model = (name) => mongoose.model(name);

// Applications in "Offer Accepted" that do not have a placement (assignedojts) yet.
async function countPendingAssignments() {
  const [accepted, placed] = await Promise.all([
    model("Application").find({ status: ST.APP.OFFER_ACCEPTED }).select("_id").lean(),
    model("AssignedOJT").find({}).select("applicationId").lean(),
  ]);
  const placedIds = new Set(placed.map((p) => p.applicationId));
  return accepted.filter((a) => !placedIds.has(a._id)).length;
}

async function getDashboard() {
  const [
    pendingStudents,
    pendingCompanies,
    pendingAssignments,
    resultsReady,
    verifiedStudents,
    approvedCompanies,
    assignedOjts,
    ongoingOjts,
    completedOjts,
    finalizedResults,
  ] = await Promise.all([
    model("Student").countDocuments({ verificationStatus: ST.STUDENT.PENDING }),
    model("Company").countDocuments({ approvalStatus: ST.COMPANY.PENDING }),
    countPendingAssignments(),
    model("Evaluation").countDocuments({ resultStatus: ST.RESULT.READY }),
    model("Student").countDocuments({ verificationStatus: ST.STUDENT.VERIFIED }),
    model("Company").countDocuments({ approvalStatus: ST.COMPANY.APPROVED }),
    model("AssignedOJT").countDocuments({ status: ST.OJT.ASSIGNED }),
    model("AssignedOJT").countDocuments({ status: ST.OJT.ONGOING }),
    model("AssignedOJT").countDocuments({ status: ST.OJT.COMPLETED }),
    model("Evaluation").countDocuments({ resultStatus: ST.RESULT.FINALIZED }),
  ]);

  return {
    pending: {
      students: pendingStudents,
      companies: pendingCompanies,
      mentorAssignments: pendingAssignments,
      resultsToFinalize: resultsReady,
    },
    stats: {
      verifiedStudents,
      approvedCompanies,
      assignedOjts,
      ongoingOjts,
      completedOjts,
      finalizedResults,
    },
  };
}

module.exports = { getDashboard };
