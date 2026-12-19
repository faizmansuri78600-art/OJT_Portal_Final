// OWNER: Sameer. Thin controllers: read the request, call a service, answer with { success, data, message, code }.
const asyncHandler = require("../utils/asyncHandler");
const { ok, created } = require("../utils/response");
const dashboardService = require("../services/studentDashboard.service");
const attendanceService = require("../services/attendance.service");
const companyAttendanceService = require("../services/companyAttendance.service");
const diaryService = require("../services/diary.service");
const reportService = require("../services/report.service");
const certificateService = require("../services/certificate.service");

// ids always come from authenticate (req.profileId, req.companyId), never from the client
const company = (req) => ({ profileId: req.profileId, companyId: req.companyId });

// ---- student dashboard
exports.dashboard = asyncHandler(async (req, res) => ok(res, await dashboardService.getDashboard(req.profile, req.user.id)));

// ---- student attendance
exports.createAttendance = asyncHandler(async (req, res) =>
  created(res, await attendanceService.createEntry(req.profileId, req.body), "Attendance saved. Waiting for company approval."));
exports.updateAttendance = asyncHandler(async (req, res) =>
  ok(res, await attendanceService.updateEntry(req.profileId, req.params.id, req.body), "Attendance updated"));
exports.myAttendance = asyncHandler(async (req, res) => ok(res, await attendanceService.listMine(req.profileId, req.query)));

// ---- student diary
exports.myDiary = asyncHandler(async (req, res) => ok(res, await diaryService.listMine(req.profileId)));
exports.createDiary = asyncHandler(async (req, res) =>
  created(res, await diaryService.createDraft(req.profileId, req.body, req.file), "Diary saved as draft"));
exports.updateDiary = asyncHandler(async (req, res) =>
  ok(res, await diaryService.updateDraft(req.profileId, req.params.id, req.body, req.file), "Diary updated"));
exports.submitDiary = asyncHandler(async (req, res) =>
  ok(res, await diaryService.submit(req.profileId, req.params.id), "Diary submitted to your mentor"));

// ---- student final report
exports.submitFinalReport = asyncHandler(async (req, res) =>
  created(res, await reportService.submitFinal(req.profileId, req.file), "Final report submitted"));
exports.myReport = asyncHandler(async (req, res) => ok(res, await reportService.getMine(req.profileId)));

// ---- certificates
exports.myCertificates = asyncHandler(async (req, res) => ok(res, await certificateService.listMine(req.profileId)));
exports.downloadCertificate = async (req, res, next) => {
  try {
    const file = await certificateService.getDownload({ user: req.user, profileId: req.profileId, companyId: req.companyId }, req.params.id);
    res.download(file.absPath, file.fileName, (err) => {
      if (err && !res.headersSent) next(err);
    });
  } catch (e) {
    next(e);
  }
};

// ---- company attendance
exports.companyList = asyncHandler(async (req, res) => ok(res, await companyAttendanceService.listEntries(company(req), req.query)));
exports.companyReview = asyncHandler(async (req, res) =>
  ok(res, await companyAttendanceService.review(company(req), req.params.id, req.body), req.body.action === "approve" ? "Entry approved" : "Entry rejected"));
exports.companyAddMissed = asyncHandler(async (req, res) =>
  created(res, await companyAttendanceService.addMissed(company(req), req.body), "Missed entry added"));
