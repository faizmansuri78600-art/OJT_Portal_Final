const Joi = require("joi");

const idPattern = /^[A-Za-z0-9_-]{1,20}$/;

const listOpportunitiesQuerySchema = Joi.object({
  keyword: Joi.string().trim().min(1).max(60),
  company: Joi.string().trim().pattern(idPattern),
  location: Joi.string().trim().min(1).max(60),
  mode: Joi.string().valid("onsite", "remote", "hybrid"),
  duration: Joi.string().trim().min(1).max(40),
  skills: Joi.string().trim().min(1).max(200), // comma separated, any skill matches
  status: Joi.string().valid("Draft", "Open", "Closed"), // ignored for students (they only see Open)
  page: Joi.number().integer().min(1).default(1),
  limit: Joi.number().integer().min(1).max(50).default(10),
}).options({ allowUnknown: false, abortEarly: false });

const opportunityIdParamSchema = Joi.object({
  id: Joi.string().pattern(idPattern).required(),
}).options({ allowUnknown: false });

module.exports = { listOpportunitiesQuerySchema, opportunityIdParamSchema };
