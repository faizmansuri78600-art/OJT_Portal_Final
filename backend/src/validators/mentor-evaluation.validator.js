const Joi = require("joi");

const params = Joi.object({ ojtId: Joi.string().pattern(/^AJ\d+$/).required() });

const marks = Joi.object({
  weeklyReportMarks: Joi.number().strict().integer().min(0).max(15),
  finalReportMarks: Joi.number().strict().integer().min(0).max(20),
  vivaMarks: Joi.number().strict().integer().min(0).max(15),
}).min(1);

const reject = (res, error) =>
  res.status(400).json({
    success: false,
    data: null,
    message: error.details[0].message,
    code: "VALIDATION_ERROR",
  });

function ojtIdOnly(req, res, next) {
  const { error } = params.validate(req.params);
  return error ? reject(res, error) : next();
}

function saveInput(req, res, next) {
  const p = params.validate(req.params);
  const b = marks.validate(req.body || {});
  const error = p.error || b.error;
  if (error) return reject(res, error);
  req.body = b.value;
  return next();
}

function submitInput(req, res, next) {
  const p = params.validate(req.params);
  const b = Joi.object({}).validate(req.body || {});
  const error = p.error || b.error;
  return error ? reject(res, error) : next();
}

module.exports = { ojtIdOnly, saveInput, submitInput };
