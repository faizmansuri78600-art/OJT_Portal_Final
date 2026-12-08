const Joi = require("joi");

const opts = { allowUnknown: false, abortEarly: false, stripUnknown: false };
const DATE = /^\d{4}-\d{2}-\d{2}$/;

const listQuerySchema = Joi.object({
  status: Joi.string().valid("Assigned", "Ongoing", "Completed", "Terminated", "Cancelled"),
  page: Joi.number().integer().min(1).default(1),
  limit: Joi.number().integer().min(1).max(100).default(10),
}).options(opts);

const confirmJoiningSchema = Joi.object({
  startDate: Joi.string().pattern(DATE).required(),
  endDate: Joi.string().pattern(DATE).required(),
  supervisorId: Joi.string().trim().max(20),
}).options(opts);

const terminationSchema = Joi.object({
  reason: Joi.string().trim().min(5).max(500).required(),
}).options(opts);

module.exports = { listQuerySchema, confirmJoiningSchema, terminationSchema };
