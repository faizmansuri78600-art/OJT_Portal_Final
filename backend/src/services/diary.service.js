// OWNER: Sameer. Weekly diary (R19, scenarios S29, S30).
const { WeeklyReport, AssignedOJT, Attendance, Student } = require("../models");
const ST = require("../constants/statuses");
const ApiError = require("../utils/ApiError");
const nextId = require("../utils/nextId");
const { todayIST } = require("../utils/dates");
const c = require("./activityCommon.service");

const EDITABLE = [ST.DIARY.DRAFT, ST.DIARY.CHANGES_REQUESTED];
const FIELDS = ["taskAssigned", "workCompleted", "learnings", "challenges"];

async function ownedDiary(studentId, id) {
  const diary = await WeeklyReport.findById(id).lean();
  if (!diary) throw ApiError.notFound("Diary not found");
  const placement = await AssignedOJT.findById(diary.assignedOjtId).lean();
  if (!placement || placement.studentId !== studentId) throw ApiError.forbidden(); // S38 style ownership check
  return { diary, placement };
}

function decorate(diary, placement, hoursByWeek) {
  const range = c.weekRange(placement.startDate, diary.weekNumber);
  const deadline = c.diaryDeadline(placement.startDate, diary.weekNumber);
  return {
    ...diary,
    weekFrom: range.from,
    weekTo: range.to,
    deadline,
    approvedHours: hoursByWeek[diary.weekNumber] || 0,
    isOverdue: EDITABLE.includes(diary.status) && Date.now() > deadline.getTime(),
    canEdit: EDITABLE.includes(diary.status),
  };
}

async function approvedHoursByWeek(placement) {
  const rows = await Attendance.find({ assignedOjtId: placement._id, approvalStatus: ST.APPROVAL.APPROVED }).select("date hoursLogged").lean();
  const out = {};
  for (const r of rows) {
    const w = c.weekNumberOf(placement.startDate, r.date);
    out[w] = (out[w] || 0) + r.hoursLogged;
  }
  return out;
}

async function listMine(studentId) {
  const placement = await c.findMyPlacement(studentId);
  if (!placement || !placement.startDate) return { placement: null, currentWeekNumber: null, items: [], missingWeeks: [] };

  const [diaries, hoursByWeek] = await Promise.all([
    WeeklyReport.find({ assignedOjtId: placement._id }).sort({ weekNumber: 1 }).lean(),
    approvedHoursByWeek(placement),
  ]);
  const current = c.currentWeekNumber(placement.startDate);
  const have = new Set(diaries.map((d) => d.weekNumber));
  const missingWeeks = [];
  for (let w = 1; w <= Math.min(current, 60); w++) if (!have.has(w)) missingWeeks.push(w);

  return {
    placement: { id: placement._id, status: placement.status, startDate: placement.startDate, endDate: placement.endDate },
    currentWeekNumber: current,
    items: diaries.map((d) => decorate(d, placement, hoursByWeek)),
    missingWeeks,
  };
}

async function createDraft(studentId, body, file) {
  const placement = await c.findMyPlacement(studentId);
  c.assertOngoing(placement);
  const current = c.currentWeekNumber(placement.startDate);
  if (body.weekNumber > current) throw ApiError.badRequest(`Week ${body.weekNumber} has not started yet (current week is ${current})`, "FUTURE_WEEK");

  const existing = await WeeklyReport.findOne({ assignedOjtId: placement._id, weekNumber: body.weekNumber }).select("_id").lean();
  if (existing) throw ApiError.conflict(`Diary for week ${body.weekNumber} already exists (${existing._id}). Edit it instead.`, "DIARY_EXISTS");

  try {
    const doc = await WeeklyReport.create({
      _id: await nextId("weeklyreports"),
      assignedOjtId: placement._id,
      weekNumber: body.weekNumber,
      taskAssigned: body.taskAssigned,
      workCompleted: body.workCompleted || "",
      learnings: body.learnings || "",
      challenges: body.challenges || "",
      attachmentUrl: file ? file.path : null,
      status: ST.DIARY.DRAFT, isLate: false, submittedOn: null, facultyRemarks: null,
    });
    return doc.toObject();
  } catch (e) {
    if (e.code === 11000) throw ApiError.conflict(`Diary for week ${body.weekNumber} already exists`, "DIARY_EXISTS");
    throw e;
  }
}

async function updateDraft(studentId, id, body, file) {
  const { diary, placement } = await ownedDiary(studentId, id);
  c.assertOngoing(placement);
  if (!EDITABLE.includes(diary.status)) {
    throw ApiError.conflict(`A diary in status "${diary.status}" cannot be edited`, "NOT_EDITABLE"); // S30
  }
  const set = {};
  for (const f of FIELDS) if (body[f] !== undefined) set[f] = body[f];
  if (file) set.attachmentUrl = file.path;
  if (!Object.keys(set).length) throw ApiError.badRequest("Nothing to update", "VALIDATION");

  const updated = await WeeklyReport.findOneAndUpdate({ _id: diary._id, status: { $in: EDITABLE } }, { $set: set }, { new: true }).lean();
  if (!updated) throw ApiError.conflict("The diary changed just now. Reload and try again.", "NOT_EDITABLE");
  if (file && diary.attachmentUrl) c.safeUnlink(diary.attachmentUrl);
  return updated;
}

async function submit(studentId, id) {
  const { diary, placement } = await ownedDiary(studentId, id);
  c.assertOngoing(placement);
  if (!EDITABLE.includes(diary.status)) throw ApiError.conflict(`A diary in status "${diary.status}" cannot be submitted`, "NOT_EDITABLE");
  if (!diary.taskAssigned || diary.taskAssigned.trim().length < 3) throw ApiError.badRequest("Task assigned is required", "VALIDATION");
  if (!diary.workCompleted || diary.workCompleted.trim().length < 10) {
    throw ApiError.badRequest("Work completed is required (at least 10 characters)", "VALIDATION");
  }

  // isLate is decided at the FIRST submission only (S29). A re-submission after "Changes Requested" keeps it.
  const firstSubmission = !diary.submittedOn;
  const isLate = firstSubmission ? Date.now() > c.diaryDeadline(placement.startDate, diary.weekNumber).getTime() : diary.isLate;

  const updated = await WeeklyReport.findOneAndUpdate(
    { _id: diary._id, status: { $in: EDITABLE } },
    { $set: { status: ST.DIARY.SUBMITTED, submittedOn: firstSubmission ? todayIST() : diary.submittedOn, isLate } },
    { new: true }
  ).lean();
  if (!updated) throw ApiError.conflict("The diary changed just now. Reload and try again.", "NOT_EDITABLE");

  const student = await Student.findById(studentId).select("name").lean();
  await c.notifyMentor(placement, {
    type: "DiarySubmitted", message: `Diary week ${diary.weekNumber} submitted by ${student ? student.name : "a student"}.`, link: "/mentor/diary",
  });
  return updated;
}

module.exports = { listMine, createDraft, updateDraft, submit };
