const service = require("../services/companyApplication.service");
const { listQuerySchema, statusBodySchema } = require("../validators/companyApplication.validator");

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

async function detail(req, res, next) {
  try {
    return ok(res, await service.getOwn(req.companyId, req.params.id));
  } catch (err) {
    return next(err);
  }
}

async function changeStatus(req, res, next) {
  try {
    const { error, value } = statusBodySchema.validate(req.body || {});
    if (error) return invalid(res, error);
    const data = await service.changeStatus(req.companyId, req.params.id, value);
    return ok(res, data, `Application moved to ${value.status}`);
  } catch (err) {
    return next(err);
  }
}

module.exports = { list, detail, changeStatus };
