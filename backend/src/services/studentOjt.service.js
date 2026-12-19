const { AssignedOJT, Application, OJTOpportunity, Company, Faculty, CompanyCoordinator, User, Attendance } = require("../models");
const ApiError = require("../utils/ApiError");
const ST = require("../constants/statuses");

// Only Approved hours count for marks and certificate (D6). Pending hours are shown separately.
async function hoursFor(placementIds) {
  const rows = placementIds.length
    ? await Attendance.aggregate([
        { $match: { assignedOjtId: { $in: placementIds }, approvalStatus: { $in: [ST.APPROVAL.APPROVED, ST.APPROVAL.PENDING] } } },
        { $group: { _id: { id: "$assignedOjtId", approval: "$approvalStatus" }, hours: { $sum: "$hoursLogged" } } },
      ])
    : [];
  const map = new Map();
  for (const r of rows) {
    const entry = map.get(r._id.id) || { approved: 0, pending: 0 };
    if (r._id.approval === ST.APPROVAL.APPROVED) entry.approved = r.hours;
    else entry.pending = r.hours;
    map.set(r._id.id, entry);
  }
  return map;
}

function hoursBlock(entry, required) {
  const approved = entry ? entry.approved : 0;
  const pending = entry ? entry.pending : 0;
  return {
    approved,
    pending,
    required,
    remaining: Math.max(0, required - approved),
    percent: required > 0 ? Math.min(100, Math.round((approved / required) * 100)) : 0,
  };
}

const byRecent = (a, b) => String(b.startDate || "").localeCompare(String(a.startDate || "")) || String(b._id).localeCompare(String(a._id));

async function getMyOjt(profileId) {
  if (!profileId) throw ApiError.notFound("Student profile not found", "STUDENT_NOT_FOUND");

  const placements = (await AssignedOJT.find({ studentId: profileId }).lean()).sort(byRecent);
  const active = placements.find((p) => ST.ACTIVE_OJT.includes(p.status));
  const currentDoc = active || placements[0] || null;

  // An accepted offer that has no placement yet is waiting for the Coordinator to assign a mentor.
  const accepted = await Application.find({ studentId: profileId, status: ST.APP.OFFER_ACCEPTED }).lean();
  const placedIds = new Set(placements.map((p) => p.applicationId));
  const waiting = accepted.filter((a) => !placedIds.has(a._id)).sort((a, b) => String(b._id).localeCompare(String(a._id)))[0] || null;

  const applicationIds = [...placements.map((p) => p.applicationId), ...(waiting ? [waiting._id] : [])];
  const applications = await Application.find({ _id: { $in: applicationIds } }).select("opportunityId").lean();
  const appById = new Map(applications.map((a) => [a._id, a]));
  const opportunities = await OJTOpportunity.find({ _id: { $in: applications.map((a) => a.opportunityId) } })
    .select("title mode location companyId")
    .lean();
  const oppById = new Map(opportunities.map((o) => [o._id, o]));

  const companyIds = [...new Set([...placements.map((p) => p.companyId), ...opportunities.map((o) => o.companyId)])];
  const companies = await Company.find({ _id: { $in: companyIds } }).select("companyName city").lean();
  const companyById = new Map(companies.map((c) => [c._id, c]));

  const facultyIds = [...new Set(placements.map((p) => p.facultyId))];
  const supervisorIds = [...new Set(placements.map((p) => p.supervisorId).filter(Boolean))];
  const [faculty, supervisors] = await Promise.all([
    Faculty.find({ _id: { $in: facultyIds } }).select("userId name department designation").lean(),
    CompanyCoordinator.find({ _id: { $in: supervisorIds } }).select("userId name designation").lean(),
  ]);
  const users = await User.find({ _id: { $in: [...faculty, ...supervisors].map((p) => p.userId) } }).select("email").lean();
  const emailByUser = new Map(users.map((u) => [u._id, u.email]));
  const facultyById = new Map(faculty.map((f) => [f._id, f]));
  const supervisorById = new Map(supervisors.map((s) => [s._id, s]));

  const hours = await hoursFor(placements.map((p) => p._id));

  const companyCard = (companyId) => {
    const c = companyById.get(companyId);
    return c ? { id: c._id, name: c.companyName, city: c.city || null } : null;
  };
  const oppCard = (applicationId) => {
    const a = appById.get(applicationId);
    const o = a ? oppById.get(a.opportunityId) : null;
    return o ? { id: o._id, title: o.title, mode: o.mode || null, location: o.location || null } : null;
  };

  const toBrief = (p) => ({
    id: p._id,
    status: p.status,
    opportunity: oppCard(p.applicationId),
    company: companyCard(p.companyId),
    startDate: p.startDate || null,
    endDate: p.endDate || null,
  });

  const toCurrent = (p) => {
    const f = facultyById.get(p.facultyId);
    const s = p.supervisorId ? supervisorById.get(p.supervisorId) : null;
    return {
      ...toBrief(p),
      applicationId: p.applicationId,
      requiredHours: p.requiredHours,
      hours: hoursBlock(hours.get(p._id), p.requiredHours),
      mentor: f ? { id: f._id, name: f.name, email: emailByUser.get(f.userId) || null, department: f.department || null, designation: f.designation || null } : null,
      supervisor: s ? { id: s._id, name: s.name, email: emailByUser.get(s.userId) || null, designation: s.designation || null } : null,
      terminateReason: p.status === ST.OJT.TERMINATED ? p.terminateReason || null : null,
    };
  };

  const waitingOpp = waiting ? oppById.get((appById.get(waiting._id) || {}).opportunityId) : null;

  return {
    current: currentDoc ? toCurrent(currentDoc) : null,
    awaitingAssignment: waiting
      ? {
          applicationId: waiting._id,
          status: waiting.status,
          opportunity: waitingOpp
            ? { id: waitingOpp._id, title: waitingOpp.title, mode: waitingOpp.mode || null, location: waitingOpp.location || null }
            : null,
          company: waitingOpp ? companyCard(waitingOpp.companyId) : null,
          message: "Waiting for the Coordinator to assign a mentor",
        }
      : null,
    past: placements.filter((p) => !currentDoc || p._id !== currentDoc._id).map(toBrief),
  };
}

module.exports = { getMyOjt };
