const service = require("../services/coordinatorDashboard.service");
const { ok } = require("../utils/response");

async function getDashboard(req, res, next) {
  try {
    const data = await service.getDashboard();
    return ok(res, data, "Dashboard loaded");
  } catch (err) {
    return next(err);
  }
}

module.exports = { getDashboard };
