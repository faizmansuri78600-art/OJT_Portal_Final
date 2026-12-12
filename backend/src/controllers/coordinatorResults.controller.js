const service = require("../services/coordinatorResults.service");
const { ok } = require("../utils/response");

async function listResults(req, res, next) {
  try {
    const data = await service.listResults(req.query);
    return ok(res, data, "Results loaded");
  } catch (err) {
    return next(err);
  }
}

async function finalizeResult(req, res, next) {
  try {
    const data = await service.finalizeResult(req.profileId, req.params.ojtId);
    return ok(res, data, "Result finalized");
  } catch (err) {
    return next(err);
  }
}

module.exports = { listResults, finalizeResult };
