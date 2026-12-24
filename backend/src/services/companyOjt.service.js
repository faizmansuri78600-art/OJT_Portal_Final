const { AssignedOJT, Student, Faculty, CompanyCoordinator, Evaluation, Certificate, OJTOpportunity, Application, Setting } = require("../models");
const { httpError } = require("./companyProfile.service"); // from Step 1
const {
  isRealDate,
  requireApproved,
  ownPlacement,
  approvedHoursFor,
  sendNotification,
  notifyCoordinators,
} = require("./companyShared");

const nameMap = (docs) => new Map(docs.map((d) => [d._id, d]));

async function listOwn(companyId, { status, page, limit }) {
  if (!companyId) throw httpError(403, "NO_COMPANY", "No company linked to this account");
  const filter = { companyId };
  if (status) filter.status = status;

  const [rows, total] = await Promise.all([
    AssignedOJT.find(filter)
      .sort({ _id: -1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .lean(),
    AssignedOJT.countDocuments(filter),
  ]);

  const [hours, students, faculty, supervisors] = await Promise.all([
    approvedHoursFor(rows.map((r) => r._id)),
    Student.find({ _id: { $in: rows.map((r) => r.studentId) } }).select("name rollNumber department").lean(),
    Faculty.find({ _id: { $in: rows.map((r) => r.facultyId).filter(Boolean) } }).select("name").lean(),
    CompanyCoordinator.find({ _id: { $in: rows.map((r) => r.supervisorId).filter(Boolean) } })
      .select("name")
      .lean(),
  ]);
  // result, certificate and opportunity title (used by the company Certificates page)
  const ids = rows.map((r) => r._id);
  const [evaluations, certificates, applications, settings] = await Promise.all([
    Evaluation.find({ assignedOjtId: { $in: ids } }).select("assignedOjtId resultStatus totalMarks").lean(),
    Certificate.find({ assignedOjtId: { $in: ids } }).select("assignedOjtId").lean(),
    Application.find({ _id: { $in: rows.map((r) => r.applicationId).filter(Boolean) } }).select("opportunityId").lean(),
    Setting.findById("global").lean(),
  ]);
  const opportunities = await OJTOpportunity.find({ _id: { $in: applications.map((a) => a.opportunityId) } }).select("title").lean();
  const evalBy = new Map(evaluations.map((e) => [e.assignedOjtId, e]));
  const certBy = new Map(certificates.map((c) => [c.assignedOjtId, c._id]));
  const appBy = nameMap(applications);
  const oppBy = nameMap(opportunities);
  const passMark = settings?.passMark ?? 40;

  const stuBy = nameMap(students);
  const facBy = nameMap(faculty);
  const supBy = nameMap(supervisors);

  return {
    items: rows.map((r) => ({
      ...r,
      approvedHours: hours.get(r._id) || 0,
      student: stuBy.get(r.studentId) || null,
      mentor: facBy.get(r.facultyId) || null,
      supervisor: supBy.get(r.supervisorId) || null,
      opportunity: oppBy.get(appBy.get(r.applicationId)?.opportunityId) || null,
      resultStatus: evalBy.get(r._id)?.resultStatus || "Not Ready",
      totalMarks: evalBy.get(r._id)?.totalMarks ?? null,
      passMark,
      certificateId: certBy.get(r._id) || null,
    })),
    page,
    limit,
    total,
  };
}

async function confirmJoining(companyId, profileId, id, { startDate, endDate, supervisorId }) {
  await requireApproved(companyId);
  const placement = await ownPlacement(companyId, id);

  if (placement.status !== "Assigned") {
    throw httpError(409, "INVALID_STATUS", "Joining can only be confirmed for an Assigned placement");
  }
  if (!placement.facultyId) {
    throw httpError(409, "NO_MENTOR", "A mentor must be assigned before joining can be confirmed"); // S23
  }
  if (!isRealDate(startDate) || !isRealDate(endDate)) {
    throw httpError(400, "VALIDATION_ERROR", "startDate and endDate must be real dates (YYYY-MM-DD)");
  }
  if (endDate < startDate) {
    throw httpError(400, "VALIDATION_ERROR", "endDate cannot be before startDate");
  }

  // S23: the supervisor must be a coordinator of the SAME company (default: the caller).
  const supId = supervisorId || profileId;
  const supervisor = await CompanyCoordinator.findOne({ _id: supId, companyId }).select("_id").lean();
  if (!supervisor) {
    throw httpError(400, "INVALID_SUPERVISOR", "Supervisor must belong to your company");
  }

  const updated = await AssignedOJT.findOneAndUpdate(
    { _id: id, companyId, status: "Assigned", facultyId: { $ne: null } },
    { $set: { startDate, endDate, supervisorId: supId, status: "Ongoing" } },
    { new: true }
  ).lean();
  if (!updated) throw httpError(409, "INVALID_STATUS", "Placement status has already changed");

  const [student, mentor] = await Promise.all([
    Student.findById(placement.studentId).select("userId").lean(),
    Faculty.findById(placement.facultyId).select("userId").lean(),
  ]);
  await sendNotification(student?.userId, `Your OJT has started on ${startDate}.`, "/student/my-ojt");
  await sendNotification(mentor?.userId, `OJT started on ${startDate} for one of your students.`, "/mentor/students");

  return updated;
}

async function requestTermination(companyId, profileId, id, { reason }) {
  await requireApproved(companyId);
  const placement = await ownPlacement(companyId, id);

  if (!["Assigned", "Ongoing"].includes(placement.status)) {
    throw httpError(409, "INVALID_STATUS", "Only an Assigned or Ongoing placement can be terminated");
  }
  if (placement.terminationRequest?.status === "Pending") {
    throw httpError(409, "ALREADY_REQUESTED", "A termination request is already waiting for the coordinator");
  }

  const updated = await AssignedOJT.findOneAndUpdate(
    {
      _id: id,
      companyId,
      status: { $in: ["Assigned", "Ongoing"] },
      "terminationRequest.status": { $ne: "Pending" },
    },
    {
      $set: {
        terminationRequest: {
          reason,
          requestedOn: new Date(),
          requestedByCoordinatorId: profileId,
          status: "Pending",
        },
      },
    },
    { new: true }
  ).lean();
  if (!updated) throw httpError(409, "ALREADY_REQUESTED", "Request could not be saved, please refresh");

  const student = await Student.findById(placement.studentId).select("name rollNumber").lean();
  await notifyCoordinators(
    `Termination requested for ${student?.name || "a student"} (${student?.rollNumber || placement._id}): ${reason}`
  );

  return updated;
}

module.exports = { listOwn, confirmJoining, requestTermination };
