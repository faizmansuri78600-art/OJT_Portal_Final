const Joi = require("joi");

// Whole or half numbers only (S34): 7.3, -1, 21 and "abc" are rejected.
const evaluationSchema = Joi.object({
  performanceMarks: Joi.number().min(0).max(20).multiple(0.5),
  punctualityMarks: Joi.number().min(0).max(10).multiple(0.5),
})
  .min(1)
  .options({ allowUnknown: false, abortEarly: false, stripUnknown: false });

module.exports = { evaluationSchema };
