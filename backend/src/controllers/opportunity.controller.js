const service = require("../services/opportunity.service");
const {
  createOpportunitySchema,
  updateOpportunitySchema,
  listQuerySchema,
} = require("../validators/opportunity.validator");

const ok = (res, data, message = "OK", status = 200) =>
  res.status(status).json({ success: true, data, message, code: "OK" });

const invalid = (res, error) =>
  res.status(400).json({
    success: false,
    data: error.details.map((d) => d.message),
    message: "Validation failed",
    code: "VALIDATION_ERROR",
  });

async function listMine(req, res, next) {
  try {
    const { error, value } = listQuerySchema.validate(req.query);
    if (error) return invalid(res, error);
    return ok(res, await service.listOwn(req.companyId, value));
  } catch (err) {
    return next(err);
  }
}

async function create(req, res, next) {
  try {
    const { error, value } = createOpportunitySchema.validate(req.body || {});
    if (error) return invalid(res, error);
    const data = await service.create(req.companyId, req.profileId, value);
    return ok(res, data, "Opportunity created", 201);
  } catch (err) {
    return next(err);
  }
}

async function update(req, res, next) {
  try {
    const { error, value } = updateOpportunitySchema.validate(req.body || {});
    if (error) return invalid(res, error);
    const data = await service.update(req.companyId, req.params.id, value);
    return ok(res, data, "Opportunity updated");
  } catch (err) {
    return next(err);
  }
}

async function publish(req, res, next) {
  try {
    return ok(res, await service.publish(req.companyId, req.params.id), "Opportunity published");
  } catch (err) {
    return next(err);
  }
}

async function close(req, res, next) {
  try {
    return ok(res, await service.close(req.companyId, req.params.id), "Opportunity closed");
  } catch (err) {
    return next(err);
  }
}

module.exports = { listMine, create, update, publish, close };
