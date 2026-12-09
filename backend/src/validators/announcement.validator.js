const Joi = require("joi");

const AUDIENCES = ["All", "Students", "Companies", "Mentors"];

const idParam = Joi.object({ id: Joi.string().pattern(/^AN\d+$/).required() });

const createBody = Joi.object({
  title: Joi.string().trim().min(3).max(150).required(),
  message: Joi.string().trim().min(3).max(2000).required(),
  audience: Joi.string().valid(...AUDIENCES).required(),
  expiresOn: Joi.date().iso().greater("now").allow(null),
});

const updateBody = Joi.object({
  title: Joi.string().trim().min(3).max(150),
  message: Joi.string().trim().min(3).max(2000),
  audience: Joi.string().valid(...AUDIENCES),
  expiresOn: Joi.date().iso().allow(null),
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
