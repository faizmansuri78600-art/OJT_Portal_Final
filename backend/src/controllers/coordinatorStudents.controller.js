const service = require("../services/coordinatorStudents.service");
const { ok } = require("../utils/response");

async function listStudents(req, res, next) {
  try {
    const data = await service.listStudents(req.query);
    return ok(res, data, "Students loaded");
  } catch (err) {
    return next(err);
  }
}

module.exports = { listStudents };
