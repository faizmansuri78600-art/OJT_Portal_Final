const mongoose = require("mongoose");
const ST = require("../constants/statuses");

const model = (name) => mongoose.model(name);

// Applications in "Offer Accepted" that have no placement (assignedojts) yet.
// These are the students waiting for the coordinator to assign a mentor.
async function listPendingAssignments({ page = 1, limit = 20 } = {}) {
  const placedIds = await model("AssignedOJT").distinct("applicationId");
  const filter = { status: ST.APP.OFFER_ACCEPTED, _id: { $nin: placedIds } };

  const [total, applications] = await Promise.all([
    model("Application").countDocuments(filter),
    model("Application")
      .find(filter)
      .sort({ reviewedOn: 1, _id: 1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .lean(),
  ]);

  const [students, opportunities] = await Promise.all([
    model("Student").find({ _id: { $in: applications.map((a) => a.studentId) } }).lean(),
    model("OJTOpportunity").find({ _id: { $in: applications.map((a) => a.opportunityId) } }).lean(),
  ]);
  const companies = await model("Company")
    .find({ _id: { $in: opportunities.map((o) => o.companyId) } })
    .select("companyName")
    .lean();

  const studentById = new Map(students.map((s) => [s._id, s]));
  const oppById = new Map(opportunities.map((o) => [o._id, o]));
  const companyById = new Map(companies.map((c) => [c._id, c]));

  const items = applications.map((a) => {
    const s = studentById.get(a.studentId);
    const o = oppById.get(a.opportunityId);
    const c = o ? companyById.get(o.companyId) : null;
    return {
      applicationId: a._id,
      student: s
        ? { id: s._id, name: s.name, rollNumber: s.rollNumber, department: s.department }
        : null,
      company: c ? { id: c._id, companyName: c.companyName } : null,
      opportunity: o ? { id: o._id, title: o.title, duration: o.duration, location: o.location } : null,
      appliedOn: a.appliedOn,
      reviewedOn: a.reviewedOn,
    };
  });

  return { items, page, limit, total };
}

module.exports = { listPendingAssignments };
