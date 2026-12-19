// OWNER: Sameer. GET /students/me/dashboard: everything the student dashboard shows in one call.
const { Attendance, WeeklyReport, FinalReport, Certificate, Notification, Application } = require("../models");
const ST = require("../constants/statuses");
const { todayIST } = require("../utils/dates");
const c = require("./activityCommon.service");

async function getDashboard(profile, userId) {
  const studentId = profile._id;
  const [placement, unread, appRows] = await Promise.all([
    c.findMyPlacement(studentId),
    Notification.countDocuments({ userId, isRead: false }),
    Application.aggregate([{ $match: { studentId } }, { $group: { _id: "$status", n: { $sum: 1 } } }]),
  ]);
  const byStatus = Object.fromEntries(appRows.map((r) => [r._id, r.n]));
  const base = {
    student: { id: studentId, name: profile.name, rollNumber: profile.rollNumber, department: profile.department, isVerified: !!profile.isVerified },
    applications: { total: appRows.reduce((a, r) => a + r.n, 0), byStatus },
    unreadNotifications: unread,
  };
  if (!placement) return { ...base, placement: null };

  const hours = await c.hoursSummary(placement);
  const today = todayIST();
  const [todayEntry, diaries, report, certificate] = await Promise.all([
    Attendance.findOne({ assignedOjtId: placement._id, date: today }).lean(),
    WeeklyReport.find({ assignedOjtId: placement._id }).select("weekNumber status").lean(),
    FinalReport.findOne({ assignedOjtId: placement._id }).select("status").lean(),
    Certificate.findOne({ assignedOjtId: placement._id }).select("status issueDate").lean(),
  ]);

  const count = (s) => diaries.filter((d) => d.status === s).length;
  let currentWeek = null, missing = 0, overdue = 0;
  if (placement.startDate) {
    currentWeek = c.currentWeekNumber(placement.startDate);
    const have = new Set(diaries.map((d) => d.weekNumber));
    for (let w = 1; w < currentWeek && w <= 60; w++) if (!have.has(w)) missing++; // weeks whose deadline has passed
    overdue = diaries.filter(
      (d) => [ST.DIARY.DRAFT, ST.DIARY.CHANGES_REQUESTED].includes(d.status) && Date.now() > c.diaryDeadline(placement.startDate, d.weekNumber).getTime()
    ).length;
  }

  return {
    ...base,
    placement: { id: placement._id, status: placement.status, startDate: placement.startDate, endDate: placement.endDate, requiredHours: hours.required },
    hours: { required: hours.required, approved: hours.approved, pending: hours.pending, remaining: Math.max(0, hours.remaining), percent: hours.percent },
    today: { date: today, marked: !!todayEntry, entry: todayEntry || null },
    diary: {
      currentWeek, total: diaries.length, draft: count(ST.DIARY.DRAFT), submitted: count(ST.DIARY.SUBMITTED),
      approved: count(ST.DIARY.APPROVED), changesRequested: count(ST.DIARY.CHANGES_REQUESTED),
      needsAction: count(ST.DIARY.DRAFT) + count(ST.DIARY.CHANGES_REQUESTED), overdue, missingWeeks: missing,
    },
    finalReport: {
      status: report ? report.status : null,
      canUpload: placement.status === ST.OJT.ONGOING && hours.approved >= hours.required && (!report || report.status === ST.REPORT.CHANGES_REQUESTED),
    },
    certificate: certificate ? { status: certificate.status, issueDate: certificate.issueDate } : null,
  };
}

module.exports = { getDashboard };
