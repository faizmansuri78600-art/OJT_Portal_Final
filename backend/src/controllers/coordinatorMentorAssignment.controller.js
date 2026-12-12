const service = require("../services/coordinatorMentorAssignment.service");
const { ok, created } = require("../utils/response");

async function assign(req, res, next) {
  try {
    const data = await service.assignMentor(req.profileId, req.body);
    return created(res, data, "Mentor assigned");
  } catch (err) {
    return next(err);
  }
}

async function reassign(req, res, next) {
  try {
    const data = await service.reassignMentor(req.profileId, req.params.ojtId, req.body);
    return ok(res, data, "Mentor reassigned");
  } catch (err) {
    return next(err);
  }
}

module.exports = { assign, reassign };
