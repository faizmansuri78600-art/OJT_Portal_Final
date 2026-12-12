const service = require("../services/coordinatorCompanies.service");
const { ok } = require("../utils/response");

async function listCompanies(req, res, next) {
  try {
    const data = await service.listCompanies(req.query);
    return ok(res, data, "Companies loaded");
  } catch (err) {
    return next(err);
  }
}

module.exports = { listCompanies };
