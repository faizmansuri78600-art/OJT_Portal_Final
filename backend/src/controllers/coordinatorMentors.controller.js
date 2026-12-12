const service = require("../services/coordinatorMentors.service");
const { ok } = require("../utils/response");

async function listMentors(req, res, next) {
  try {
    const data = await service.listMentors();
    return ok(res, data, "Mentors loaded");
  } catch (err) {
    return next(err);
  }
}

module.exports = { listMentors };
