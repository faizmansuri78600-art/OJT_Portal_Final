const service = require("../services/coordinatorStudentVerify.service");
const { ok } = require("../utils/response");

async function verifyStudent(req, res, next) {
  try {
    const data = await service.decideStudent(req.profileId, req.params.id, req.body);
    const message = req.body.action === "Verify" ? "Student verified" : "Student rejected";
    return ok(res, data, message);
  } catch (err) {
    return next(err);
  }
}

module.exports = { verifyStudent };
