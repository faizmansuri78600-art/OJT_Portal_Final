const service = require("../services/coordinatorTracking.service");
const { ok } = require("../utils/response");

async function listOjt(req, res, next) {
  try {
    const data = await service.listOjt(req.query);
    return ok(res, data, "OJT list loaded");
  } catch (err) {
    return next(err);
  }
}

async function listTerminationRequests(req, res, next) {
  try {
    const data = await service.listTerminationRequests(req.query);
    return ok(res, data, "Termination requests loaded");
  } catch (err) {
    return next(err);
  }
}

module.exports = { listOjt, listTerminationRequests };
