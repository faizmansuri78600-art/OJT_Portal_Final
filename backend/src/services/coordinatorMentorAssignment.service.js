const mongoose = require("mongoose");
const ApiError = require("../utils/ApiError");
const ST = require("../constants/statuses");
const nextId = require("../utils/nextId");
const { todayIST } = require("../utils/dates");
const { notify } = require("./notification.service");

const model = (name) => mongoose.model(name);
const ACTIVE = ST.ACTIVE_OJT; // ["Assigned", "Ongoing"]
const DEFAULT_MENTOR_LIMIT = 10;
const DEFAULT_REQUIRED_HOURS = 120;

// Runs fn(session) in one transaction. withTransaction retries automatically on a write conflict,
// so two coordinators assigning at the same moment cannot push a mentor above the limit.
async function inTransaction(fn) {
  const session = await mongoose.startSession();
  let result;
  try {
    await session.withTransaction(async () => {
      result = await fn(session);
    });
  } catch (err) {
    if (err && err.code === 11000) {
      throw ApiError.conflict("This student already has an active placement", "ALREADY_ASSIGNED");
    }
    throw err;
  } finally {
    await session.endSession();
  }
  return result;
}

async function loadMentor(facultyId, session) {
  const faculty = await model("Faculty").findById(facultyId).session(session).lean();
  if (!faculty) throw ApiError.notFound("Mentor not found", "MENTOR_NOT_FOUND");
  const user = await model("User").findById(faculty.userId).session(session).select("status").lean();
  if (!user || user.status !== ST.USER.ACTIVE) {
    throw ApiError.conflict("Mentor account is not active", "MENTOR_INACTIVE");
  }
  return faculty;
}

// R9: a mentor can never have more active students than settings.mentorLimit.
async function assertMentorHasRoom(facultyId, settings, session) {
  const limit = (settings && settings.mentorLimit) || DEFAULT_MENTOR_LIMIT;
  const load = await model("AssignedOJT").countDocuments({ facultyId, status: { $in: ACTIVE } }).session(session);
  if (load >= limit) {
    throw ApiError.conflict("Mentor already has the maximum number of students (" + limit + ")", "MENTOR_LIMIT_REACHED");
  }
}

async function notifyCompany(companyId, payload, session) {
  const contacts = await model("CompanyCoordinator").find({ companyId }).session(session).lean();
  for (const c of contacts) await notify(c.userId, payload, session);
}

const summary = (p) => ({
  id: p._id,
  applicationId: p.applicationId,
  studentId: p.studentId,
  companyId: p.companyId,
  facultyId: p.facultyId,
  assignedByCoordinatorId: p.assignedByCoordinatorId,
  requiredHours: p.requiredHours,
  status: p.status,
  mentorHistory: p.mentorHistory || [],
});

// POST /coordinator/mentor-assignments  (TRANSACTION)
// The placement (assignedojts) is created ONLY here, when the coordinator assigns a mentor.
async function assignMentor(coordinatorId, { applicationId, facultyId }) {
  return inTransaction(async (session) => {
    // First write of the transaction: it serialises concurrent assignments (see inTransaction).
    const ojtId = await nextId("assignedojts", session);

    const application = await model("Application").findById(applicationId).session(session).lean();
    if (!application) throw ApiError.notFound("Application not found", "APPLICATION_NOT_FOUND");
    if (application.status !== ST.APP.OFFER_ACCEPTED) {
      throw ApiError.conflict("Application is not in Offer Accepted status", "INVALID_STATE");
    }
    const existing = await model("AssignedOJT").findOne({ applicationId }).session(session).lean();
    if (existing) throw ApiError.conflict("A mentor is already assigned for this application", "ALREADY_ASSIGNED");

    const [opportunity, student] = await Promise.all([
      model("OJTOpportunity").findById(application.opportunityId).session(session).lean(),
      model("Student").findById(application.studentId).session(session).lean(),
    ]);
    if (!opportunity || !student) throw ApiError.notFound("Opportunity or student not found", "NOT_FOUND");

    const activePlacement = await model("AssignedOJT")
      .findOne({ studentId: student._id, status: { $in: ACTIVE } })
      .session(session)
      .lean();
    if (activePlacement) throw ApiError.conflict("This student already has an active placement", "ALREADY_ASSIGNED");

    const faculty = await loadMentor(facultyId, session);
    const settings = await model("Setting").findById("global").session(session).lean();
    await assertMentorHasRoom(faculty._id, settings, session);

    const [placement] = await model("AssignedOJT").create(
      [
        {
          _id: ojtId,
          applicationId,
          studentId: student._id,
          companyId: opportunity.companyId, // from the opportunity, never from the request
          facultyId: faculty._id,
          assignedByCoordinatorId: coordinatorId, // from the token
          requiredHours: (settings && settings.requiredHours) || DEFAULT_REQUIRED_HOURS,
          status: ST.OJT.ASSIGNED,
          mentorHistory: [],
        },
      ],
      { session }
    );

    await notify(student.userId, {
      type: "MentorAssigned",
      message: "Your OJT mentor is " + faculty.name + ".",
      link: "/student/my-ojt",
    }, session);
    await notify(faculty.userId, {
      type: "MentorAssigned",
      message: "A new student, " + student.name + ", has been assigned to you.",
      link: "/mentor/students",
    }, session);
    await notifyCompany(opportunity.companyId, {
      type: "MentorAssigned",
      message: "Mentor " + faculty.name + " has been assigned to " + student.name + ". You can confirm joining.",
      link: "/company/selected-students",
    }, session);

    return summary(placement.toObject());
  });
}

// PATCH /coordinator/mentor-assignments/:ojtId  (TRANSACTION)
// Reassign: reason required, the old mentor is pushed into mentorHistory, the new mentor's load is checked.
async function reassignMentor(coordinatorId, ojtId, { facultyId, reason }) {
  return inTransaction(async (session) => {
    const ojt = await model("AssignedOJT").findById(ojtId).session(session).lean();
    if (!ojt) throw ApiError.notFound("Placement not found", "OJT_NOT_FOUND");
    if (!ACTIVE.includes(ojt.status)) {
      throw ApiError.conflict("Only Assigned or Ongoing placements can be reassigned", "INVALID_STATE");
    }
    if (ojt.facultyId === facultyId) {
      throw ApiError.badRequest("This mentor is already assigned to the placement", "SAME_MENTOR");
    }

    const newMentor = await loadMentor(facultyId, session);
    const settings = await model("Setting").findById("global").session(session).lean();
    await assertMentorHasRoom(newMentor._id, settings, session);

    const history = ojt.mentorHistory || [];
    const lastTo = history.length ? history[history.length - 1].to : null;
    const entry = {
      facultyId: ojt.facultyId,
      from: lastTo || ojt.startDate || null,
      to: todayIST(),
      reason,
    };

    const updated = await model("AssignedOJT")
      .findOneAndUpdate(
        { _id: ojtId, facultyId: ojt.facultyId, status: { $in: ACTIVE } },
        { $set: { facultyId: newMentor._id }, $push: { mentorHistory: entry } },
        { new: true, session }
      )
      .lean();
    if (!updated) throw ApiError.conflict("Placement was changed by someone else, try again", "CONFLICT");

    const [student, oldMentor] = await Promise.all([
      model("Student").findById(ojt.studentId).session(session).lean(),
      model("Faculty").findById(ojt.facultyId).session(session).lean(),
    ]);

    if (student) {
      await notify(student.userId, {
        type: "MentorChanged",
        message: "Your OJT mentor is now " + newMentor.name + ".",
        link: "/student/my-ojt",
      }, session);
    }
    await notify(newMentor.userId, {
      type: "MentorChanged",
      message: "A student" + (student ? ", " + student.name + "," : "") + " has been reassigned to you.",
      link: "/mentor/students",
    }, session);
    if (oldMentor) {
      await notify(oldMentor.userId, {
        type: "MentorChanged",
        message: "A student" + (student ? ", " + student.name + "," : "") + " has been moved to another mentor. Reason: " + reason,
        link: "/mentor/students",
      }, session);
    }
    await notifyCompany(ojt.companyId, {
      type: "MentorChanged",
      message: "The mentor for " + (student ? student.name : "a student") + " is now " + newMentor.name + ".",
      link: "/company/selected-students",
    }, session);

    return summary(updated);
  });
}

module.exports = { assignMentor, reassignMentor };
