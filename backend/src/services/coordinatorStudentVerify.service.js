const mongoose = require("mongoose");
const ApiError = require("../utils/ApiError");
const ST = require("../constants/statuses");
const { notify } = require("./notification.service");
const { sendMail } = require("../utils/mailer");
const logger = require("../utils/logger");

const model = (name) => mongoose.model(name);

// Verify or Reject a student. Only a Pending student can be decided (second call -> 409).
// coordinatorId always comes from the token (req.profileId), never from the body.
async function decideStudent(coordinatorId, studentId, { action, reason }) {
  const student = await model("Student").findById(studentId).lean();
  if (!student) throw ApiError.notFound("Student not found", "STUDENT_NOT_FOUND");

  const verify = action === "Verify";
  const update = verify
    ? {
        verificationStatus: ST.STUDENT.VERIFIED,
        isVerified: true,
        verifiedByCoordinatorId: coordinatorId,
        rejectReason: null,
      }
    : {
        verificationStatus: ST.STUDENT.REJECTED,
        isVerified: false,
        verifiedByCoordinatorId: null,
        rejectReason: reason,
      };

  // Atomic: only succeeds while the student is still Pending, so two coordinators cannot both decide.
  const updated = await model("Student")
    .findOneAndUpdate(
      { _id: studentId, verificationStatus: ST.STUDENT.PENDING },
      { $set: update },
      { new: true }
    )
    .lean();
  if (!updated) throw ApiError.conflict("Student already processed", "ALREADY_PROCESSED");

  const message = verify
    ? "Your profile has been verified. You can now apply for OJT opportunities."
    : "Your profile was rejected: " + reason;
  await notify(updated.userId, {
    type: verify ? "StudentVerified" : "StudentRejected",
    message,
    link: "/student/profile",
  });

  // Email is best effort: a mail failure must not undo the decision.
  try {
    const user = await model("User").findById(updated.userId).select("email").lean();
    if (user) {
      await sendMail({
        to: user.email,
        subject: verify ? "Your OJT profile is verified" : "Your OJT profile was rejected",
        text: message,
      });
    }
  } catch (err) {
    logger.error("student verify mail failed", err);
  }

  return {
    id: updated._id,
    name: updated.name,
    verificationStatus: updated.verificationStatus,
    isVerified: updated.isVerified,
    rejectReason: updated.rejectReason || null,
  };
}

module.exports = { decideStudent };
