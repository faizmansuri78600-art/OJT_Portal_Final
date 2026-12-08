const Joi = require("joi");

const DATE = /^\d{4}-\d{2}-\d{2}$/;
const opts = { allowUnknown: false, abortEarly: false, stripUnknown: false };

const fields = {
  title: Joi.string().trim().min(3).max(120),
  description: Joi.string().trim().min(10).max(3000),
  skillsRequired: Joi.array().items(Joi.string().trim().max(50)).max(20).single(),
  duration: Joi.alternatives().try(Joi.string().trim().max(50), Joi.number().positive().max(1000)),
  location: Joi.string().trim().max(120),
  mode: Joi.string().valid("onsite", "remote", "hybrid"),
  isPaid: Joi.boolean(),
  seats: Joi.number().integer().min(1).max(500),
  lastDate: Joi.string().pattern(DATE),
};

const createOpportunitySchema = Joi.object({
  ...fields,
  title: fields.title.required(),
  description: fields.description.required(),
  seats: fields.seats.required(),
  lastDate: fields.lastDate.required(),
  status: Joi.string().valid("Draft", "Open").default("Draft"),
}).options(opts);

const updateOpportunitySchema = Joi.object(fields).min(1).options(opts);

const listQuerySchema = Joi.object({
  status: Joi.string().valid("Draft", "Open", "Closed"),
  page: Joi.number().integer().min(1).default(1),
  limit: Joi.number().integer().min(1).max(100).default(10),
}).options(opts);

module.exports = { createOpportunitySchema, updateOpportunitySchema, listQuerySchema };
