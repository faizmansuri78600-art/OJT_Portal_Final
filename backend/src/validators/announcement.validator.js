const Joi = require("joi");

const isRealDate = (value, helpers) => {
  const parsed = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(parsed.getTime()) && parsed.toISOString().slice(0, 10) === value ? value : helpers.error("any.invalid");
};
const dateOnly = Joi.string().pattern(/^\d{4}-\d{2}-\d{2}$/).custom(isRealDate).messages({
  "string.pattern.base": "Date must be YYYY-MM-DD",
  "any.invalid": "Not a real date",
});

const AUDIENCES = ["All", "Students", "Companies", "Mentors"];

const idParam = Joi.object({ id: Joi.string().pattern(/^AN\d+$/).required() });

const createBody = Joi.object({
  title: Joi.string().trim().min(3).max(150).required(),
  message: Joi.string().trim().min(3).max(2000).required(),
  audience: Joi.string().valid(...AUDIENCES).required(),
  expiresOn: dateOnly.allow(null),
});

const updateBody = Joi.object({
  title: Joi.string().trim().min(3).max(150),
  message: Joi.string().trim().min(3).max(2000),
  audience: Joi.string().valid(...AUDIENCES),
  expiresOn: dateOnly.allow(null),
}).min(1);

const reject = (res, error) =>
  res.status(400).json({ success: false, data: null, message: error.details[0].message, code: "VALIDATION_ERROR" });

const build = (paramSchema, bodySchema) => (req, res, next) => {
  const p = paramSchema ? paramSchema.validate(req.params) : {};
  const b = bodySchema.validate(req.body || {});
  const error = p.error || b.error;
  if (error) return reject(res, error);
  req.body = b.value;
  return next();
};

module.exports = {
  noInput: build(null, Joi.object({})),
  createInput: build(null, createBody),
  updateInput: build(idParam, updateBody),
  deleteInput: build(idParam, Joi.object({})),
};
