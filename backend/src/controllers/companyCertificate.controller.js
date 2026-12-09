const service = require("../services/companyCertificate.service");
const { emptyBodySchema } = require("../validators/companyCertificate.validator");

async function issue(req, res, next) {
  try {
    const { error } = emptyBodySchema.validate(req.body || {});
    if (error) {
      return res.status(400).json({
        success: false,
        data: error.details.map((d) => d.message),
        message: "Validation failed",
        code: "VALIDATION_ERROR",
      });
    }
    const data = await service.issue(req.companyId, req.profileId, req.params.ojtId);
    return res.status(201).json({ success: true, data, message: "Certificate issued", code: "OK" });
  } catch (err) {
    return next(err);
  }
}

module.exports = { issue };
