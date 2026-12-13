// Joi schemas for /public/* (Junaid). Unknown fields are rejected. Objects such as {"$ne":""} fail string().
const Joi = require("joi");
const { PAGE_KEYS } = require("../constants/webSections");
const ST = require("../constants/statuses");

const noQuery = Joi.object({});
const pageKeyParam = Joi.object({ pageKey: Joi.string().valid(...PAGE_KEYS).required() });
const newsIdParam = Joi.object({ id: Joi.string().pattern(/^NW\d+$/).required() });
const newsQuery = Joi.object({
  category: Joi.string().valid(...Object.values(ST.NEWS_CATEGORY)),
  page: Joi.number().integer().min(1).default(1),
  limit: Joi.number().integer().min(1).max(50).default(10),
});
const faqQuery = Joi.object({ category: Joi.string().valid(...Object.values(ST.FAQ_CATEGORY)) });

// R24. `website` is the hidden honeypot field: real visitors leave it empty.
const contactBody = Joi.object({
  name: Joi.string().trim().min(2).max(80).required(),
  email: Joi.string().trim().email().max(120).required(),
  phone: Joi.string().trim().pattern(/^\d{7,15}$/).allow("", null).messages({ "string.pattern.base": "Phone must be 7 to 15 digits" }),
  subject: Joi.string().trim().min(3).max(120).required(),
  message: Joi.string().trim().min(10).max(2000).required(),
  website: Joi.string().allow("", null).max(500),
});

module.exports = { noQuery, pageKeyParam, newsIdParam, newsQuery, faqQuery, contactBody };
