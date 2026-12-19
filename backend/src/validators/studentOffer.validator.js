const Joi = require("joi");

const idPattern = /^[A-Za-z0-9_-]{1,20}$/;

const applicationIdParamSchema = Joi.object({
  id: Joi.string().pattern(idPattern).required(),
}).options({ allowUnknown: false });

// Only the action. The student id comes from the token, the application id from the URL (and is checked against the token).
const respondSchema = Joi.object({
  action: Joi.string().valid("accept", "decline").required(),
}).options({ allowUnknown: false, abortEarly: false });

module.exports = { applicationIdParamSchema, respondSchema };
