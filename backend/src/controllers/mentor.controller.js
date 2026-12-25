const mentorService = require("../services/mentor.service");
const { writeStudentPdf } = require("../utils/studentPdf");

const send = (res, status, success, data, message, code) =>
  res.status(status).json({ success, data, message, code });

async function dashboard(req, res, next) {
  try {
    const data = await mentorService.getDashboard(req.profileId, req.profile.userId);
    return send(res, 200, true, data, "Dashboard loaded", "OK");
  } catch (err) {
    return next(err);
  }
}

async function students(req, res, next) {
  try {
    const data = await mentorService.getStudents(req.profileId);
    return send(res, 200, true, data, "Students loaded", "OK");
  } catch (err) {
    return next(err);
  }
}

async function studentDetail(req, res, next) {
  try {
    const data = await mentorService.getStudentDetail(req.profileId, req.params.ojtId);
    if (!data) return send(res, 404, false, null, "Student not found", "NOT_FOUND");
    return send(res, 200, true, data, "Student loaded", "OK");
  } catch (err) {
    return next(err);
  }
}

async function studentPdf(req, res, next) {
  try {
    const data = await mentorService.getStudentReport(req.profileId, req.params.ojtId);
    if (!data) return send(res, 404, false, null, "Student not found", "NOT_FOUND");
    const name = String(data.student.rollNumber || req.params.ojtId).replace(/[^A-Za-z0-9-]/g, "_");
    res.setHeader("Content-Type", "application/pdf");
    res.setHeader("Content-Disposition", `attachment; filename="OJT-Report-${name}.pdf"`);
    return writeStudentPdf(res, data);
  } catch (err) {
    return next(err);
  }
}

module.exports = { dashboard, students, studentDetail, studentPdf };
