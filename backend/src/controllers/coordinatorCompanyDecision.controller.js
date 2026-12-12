const service = require("../services/coordinatorCompanyDecision.service");
const { ok } = require("../utils/response");

const MESSAGES = { Approve: "Company approved", Reject: "Company rejected", Suspend: "Company suspended" };

async function decide(req, res, next) {
  try {
    const data = await service.decideCompany(req.profileId, req.params.id, req.body);
    return ok(res, data, MESSAGES[req.body.decision]);
  } catch (err) {
    return next(err);
  }
}

module.exports = { decide };
