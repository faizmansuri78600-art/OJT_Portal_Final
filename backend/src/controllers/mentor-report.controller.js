const reportService = require("../services/mentor-report.service");

const send = (res, status, success, data, message, code) =>
  res.status(status).json({ success, data, message, code });

async function list(req, res, next) {
  try {
    const data = await reportService.listReports(req.profileId);
    return send(res, 200, true, data, "Reports loaded", "OK");
  } catch (err) {
    return next(err);
  }
}

async function review(req, res, next) {
  try {
    const { data, error } = await reportService.reviewReport(req.profileId, req.params.id, req.body);
    if (error) return send(res, error.status, false, null, error.message, error.code);
    return send(res, 200, true, data, "Report reviewed", "OK");
  } catch (err) {
    return next(err);
  }
}

module.exports = { list, review };
