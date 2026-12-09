const service = require("../services/companyDashboard.service");

async function getDashboard(req, res, next) {
  try {
    const data = await service.getDashboard(req.companyId);
    return res.status(200).json({ success: true, data, message: "OK", code: "OK" });
  } catch (err) {
    return next(err);
  }
}

module.exports = { getDashboard };
