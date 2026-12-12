const Joi = require("joi");
const stripHtml = require("../utils/stripHtml");

// Plain text only (W5): strip HTML first, then check the cleaned length (rules run in this order).
const text = (min, max) => Joi.string().custom((value) => stripHtml(value)).min(min).max(max);

const idPattern = /^PT\d{3,}$/;
const mediaId = Joi.string().pattern(/^MF\d{3,}$/).allow(null);
const companyId = Joi.string().pattern(/^C\d{3,}$/).allow(null);
// Only http / https links. "javascript:" and other schemes are rejected.
const website = Joi.string().trim().max(300).uri({ scheme: ["http", "https"] });

const idParamSchema = Joi.object({ id: Joi.string().pattern(idPattern).required() });

const listQuerySchema = Joi.object({
  status: Joi.string().valid("Draft", "Published", "Archived"),
  page: Joi.number().integer().min(1).default(1),
  limit: Joi.number().integer().min(1).max(100).default(20),
});

const createBodySchema = Joi.object({
  name: text(2, 150).required(),
  logoMediaId: mediaId,
  website: website.required(),
  displayOrder: Joi.number().integer().min(0).max(9999),
  companyId,
});

const updateBodySchema = Joi.object({
  name: text(2, 150),
  logoMediaId: mediaId,
  website,
  displayOrder: Joi.number().integer().min(0).max(9999),
  companyId,
}).min(1);

const statusBodySchema = Joi.object({
  action: Joi.string().valid("publish", "archive").required(),
});

module.exports = { idParamSchema, listQuerySchema, createBodySchema, updateBodySchema, statusBodySchema };
