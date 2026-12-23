const service = require("../services/coordinatorOjtUpdate.service");
const { ok } = require("../utils/response");

const MESSAGES = { extend: "End date extended", terminate: "OJT terminated", cancel: "OJT cancelled" };

async function update(req, res, next) {
  try {
    const data = await service.updateOjt(req.profileId, req.params.id, req.body);
    return ok(res, data, MESSAGES[req.body.action]);
  } catch (err) {
    return next(err);
  }
}

module.exports = { update };
