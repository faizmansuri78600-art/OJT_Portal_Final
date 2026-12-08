const service = require("../services/companyEvaluation.service");
const { evaluationSchema } = require("../validators/companyEvaluation.validator");

const ok = (res, data, message = "OK", status = 200) =>
  res.status(status).json({ success: true, data, message, code: "OK" });

async function getOne(req, res, next) {
  try {
    return ok(res, await service.getOne(req.companyId, req.params.ojtId));
  } catch (err) {
    return next(err);
  }
}

async function saveDraft(req, res, next) {
  try {
    const { error, value } = evaluationSchema.validate(req.body || {});
    if (error) {
      return res.status(400).json({
        success: false,
        data: error.details.map((d) => d.message),
        message: "Validation failed",
        code: "VALIDATION_ERROR",
      });
    }
    return ok(res, await service.saveDraft(req.companyId, req.params.ojtId, value), "Draft saved");
  } catch (err) {
    return next(err);
  }
}

async function submit(req, res, next) {
  try {
    const data = await service.submit(req.companyId, req.profileId, req.params.ojtId);
    return ok(res, data, "Evaluation submitted");
  } catch (err) {
    return next(err);
  }
}

module.exports = { getOne, saveDraft, submit };
