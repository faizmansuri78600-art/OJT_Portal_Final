const Joi = require("joi");

const opts = { allowUnknown: false, abortEarly: false, stripUnknown: false };

const APP_STATUSES = [
  "Applied",
  "Under Review",
  "Selected",
  "Offer Accepted",
  "Rejected",
  "Withdrawn",
  "Offer Declined",
];

const listQuerySchema = Joi.object({
  opportunityId: Joi.string().trim().max(20),
  status: Joi.string().valid(...APP_STATUSES),
  page: Joi.number().integer().min(1).default(1),
  limit: Joi.number().integer().min(1).max(100).default(10),
}).options(opts);

const statusBodySchema = Joi.object({
  status: Joi.string().valid("Under Review", "Selected", "Rejected").required(),
  reason: Joi.string()
    .trim()
    .min(3)
    .max(500)
    .when("status", { is: "Rejected", then: Joi.required(), otherwise: Joi.forbidden() }),
}).options(opts);

module.exports = { listQuerySchema, statusBodySchema };
