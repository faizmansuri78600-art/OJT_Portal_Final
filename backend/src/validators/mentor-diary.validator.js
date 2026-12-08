const Joi = require("joi");

const params = Joi.object({ id: Joi.string().pattern(/^WR\d+$/).required() });

const body = Joi.object({
  status: Joi.string().valid("Approved", "Changes Requested").required(),
  facultyRemarks: Joi.string().trim().max(1000).when("status", {
    is: "Changes Requested",
    then: Joi.required(),
    otherwise: Joi.optional().allow(""),
  }),
});

function reviewInput(req, res, next) {
  const paramCheck = params.validate(req.params);
  const bodyCheck = body.validate(req.body || {});
  const error = paramCheck.error || bodyCheck.error;
  if (error) {
    return res.status(400).json({
      success: false,
      data: null,
      message: error.details[0].message,
      code: "VALIDATION_ERROR",
    });
  }
  req.body = bodyCheck.value;
  return next();
}

module.exports = { reviewInput };
