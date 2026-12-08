const mongoose = require("mongoose");
const { notify } = require("./notification.service");

const model = (name) => mongoose.model(name);
const ACTIVE = ["Assigned", "Ongoing"];

const fail = (status, code, message) => ({ error: { status, code, message } });

async function listSubmittedDiaries(facultyId) {
  const placements = await model("AssignedOJT")
    .find({ facultyId, status: { $in: ACTIVE } })
    .lean();
  const diaries = await model("WeeklyReport")
    .find({ assignedOjtId: { $in: placements.map((p) => p._id) }, status: "Submitted" })
    .sort({ submittedOn: 1 })
    .lean();
  const students = await model("Student")
    .find({ _id: { $in: placements.map((p) => p.studentId) } })
    .lean();

  return diaries.map((diary) => {
    const placement = placements.find((p) => p._id === diary.assignedOjtId);
    const student = students.find((s) => s._id === placement.studentId);
    return {
      ...diary,
      isLate: Boolean(diary.isLate),
      studentName: student?.name,
      rollNumber: student?.rollNumber,
    };
  });
}

async function reviewDiary(facultyId, diaryId, { status, facultyRemarks }) {
  const diary = await model("WeeklyReport").findById(diaryId).lean();
  const placement =
    diary &&
    (await model("AssignedOJT")
      .findOne({ _id: diary.assignedOjtId, facultyId, status: { $in: ACTIVE } })
      .lean());
  if (!placement) return fail(404, "NOT_FOUND", "Diary not found");

  const updated = await model("WeeklyReport")
    .findOneAndUpdate(
      { _id: diaryId, status: "Submitted" },
      { $set: { status, facultyRemarks: facultyRemarks || "" } },
      { new: true, runValidators: true }
    )
    .lean();
  if (!updated) return fail(409, "CONFLICT", "Diary is not awaiting review");

  const student = await model("Student").findById(placement.studentId).lean();
  if (student) {
    const result = status === "Approved" ? "was approved" : "needs changes";
    // Check these arguments against notify() in notification.service.js
       await notify(student.userId, {
      type: "DiaryReviewed",
      message: `Your week ${updated.weekNumber} diary ${result}.`,
      link: `/student/diary/${updated.weekNumber}`,
    });
  }

  return { data: updated };
}

module.exports = { listSubmittedDiaries, reviewDiary };
