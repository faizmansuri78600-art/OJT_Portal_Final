const Joi = require("joi");

const check = (schemas) => (req, res, next) => {
  for (const part of ["params", "query", "body"]) {
    const schema = schemas[part] || Joi.object({});
    const { error } = schema.validate(req[part] || {});
    if (error) {
      return res.status(400).json({
        success: false,
        data: null,
        message: error.details[0].message,
        code: "VALIDATION_ERROR",
      });
    }
  }
  return next();
};

const noInput = check({});
const ojtIdParam = check({
  params: Joi.object({ ojtId: Joi.string().pattern(/^AJ\d+$/).required() }),
});

module.exports = { noInput, ojtIdParam };
