const Joi = require("joi");

const idPattern = /^[A-Za-z0-9_-]{1,20}$/;

// studentId is never accepted from the client: it comes from the token (req.profileId).
const applySchema = Joi.object({
  opportunityId: Joi.string().pattern(idPattern).required(),
  coverNote: Joi.string().trim().max(500).allow("", null),
}).options({ allowUnknown: false, abortEarly: false });

const myApplicationsQuerySchema = Joi.object({
  status: Joi.string().valid(
    "Applied", "Under Review", "Selected", "Offer Accepted", "Rejected", "Withdrawn", "Offer Declined"
  ),
  page: Joi.number().integer().min(1).default(1),
  limit: Joi.number().integer().min(1).max(50).default(20),
}).options({ allowUnknown: false, abortEarly: false });

module.exports = { applySchema, myApplicationsQuerySchema };
