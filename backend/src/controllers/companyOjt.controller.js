const service = require("../services/companyOjt.service");
const {
  listQuerySchema,
  confirmJoiningSchema,
  terminationSchema,
} = require("../validators/companyOjt.validator");

const ok = (res, data, message = "OK", status = 200) =>
  res.status(status).json({ success: true, data, message, code: "OK" });

const invalid = (res, error) =>
  res.status(400).json({
    success: false,
    data: error.details.map((d) => d.message),
    message: "Validation failed",
    code: "VALIDATION_ERROR",
  });

async function list(req, res, next) {
  try {
    const { error, value } = listQuerySchema.validate(req.query);
    if (error) return invalid(res, error);
    return ok(res, await service.listOwn(req.companyId, value));
  } catch (err) {
    return next(err);
  }
}

async function confirmJoining(req, res, next) {
  try {
    const { error, value } = confirmJoiningSchema.validate(req.body || {});
    if (error) return invalid(res, error);
    const data = await service.confirmJoining(req.companyId, req.profileId, req.params.id, value);
    return ok(res, data, "Joining confirmed. OJT is now Ongoing");
  } catch (err) {
    return next(err);
  }
}

async function requestTermination(req, res, next) {
  try {
    const { error, value } = terminationSchema.validate(req.body || {});
    if (error) return invalid(res, error);
    const data = await service.requestTermination(req.companyId, req.profileId, req.params.id, value);
    return ok(res, data, "Termination request sent to the coordinator");
  } catch (err) {
    return next(err);
  }
}

module.exports = { list, confirmJoining, requestTermination };
