const service = require("../services/companyProfile.service");
const { updateCompanySchema } = require("../validators/companyProfile.validator");

const ok = (res, data, message = "OK", status = 200) =>
  res.status(status).json({ success: true, data, message, code: "OK" });

async function getMe(req, res, next) {
  try {
    const data = await service.getMyCompany(req.companyId, req.profileId);
    return ok(res, data);
  } catch (err) {
    return next(err);
  }
}

async function updateMe(req, res, next) {
  try {
    const { error, value } = updateCompanySchema.validate(req.body || {});
    if (error) {
      return res.status(400).json({
        success: false,
        data: error.details.map((d) => d.message),
        message: "Validation failed",
        code: "VALIDATION_ERROR",
      });
    }
    const data = await service.updateMyCompany(req.companyId, value, req.file);
    return ok(res, data, "Company profile updated");
  } catch (err) {
    return next(err);
  }
}

async function getColleagues(req, res, next) {
  try {
    const data = await service.listColleagues(req.companyId);
    return ok(res, data);
  } catch (err) {
    return next(err);
  }
}

module.exports = { getMe, updateMe, getColleagues };
