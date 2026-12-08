const Joi = require("joi");

const updateCompanySchema = Joi.object({
  companyName: Joi.string().trim().min(2).max(120),
  street: Joi.string().trim().max(200).allow(""),
  city: Joi.string().trim().max(80).allow(""),
  state: Joi.string().trim().max(80).allow(""),
  zipCode: Joi.string().trim().pattern(/^[0-9A-Za-z -]{3,10}$/).allow(""),
  website: Joi.string().trim().uri({ scheme: ["http", "https"] }).max(200).allow(""),
  description: Joi.string().trim().max(2000).allow(""),
})
  .min(1)
  .options({ allowUnknown: false, abortEarly: false, stripUnknown: false });

module.exports = { updateCompanySchema };
