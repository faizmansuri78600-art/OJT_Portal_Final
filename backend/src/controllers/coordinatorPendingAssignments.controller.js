const service = require("../services/coordinatorPendingAssignments.service");
const { ok } = require("../utils/response");

async function listPendingAssignments(req, res, next) {
  try {
    const data = await service.listPendingAssignments(req.query);
    return ok(res, data, "Pending assignments loaded");
  } catch (err) {
    return next(err);
  }
}

module.exports = { listPendingAssignments };
