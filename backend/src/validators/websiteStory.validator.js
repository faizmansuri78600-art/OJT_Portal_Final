const Joi = require("joi");
const stripHtml = require("../utils/stripHtml");

// Plain text only (W5): strip HTML first, then check the cleaned length (rules run in this order).
const text = (min, max) => Joi.string().custom((value) => stripHtml(value)).min(min).max(max);

const idPattern = /^SS\d{3,}$/;
const mediaId = Joi.string().pattern(/^MF\d{3,}$/).allow(null);

const idParamSchema = Joi.object({ id: Joi.string().pattern(idPattern).required() });

const listQuerySchema = Joi.object({
  status: Joi.string().valid("Draft", "Published", "Archived"),
  page: Joi.number().integer().min(1).default(1),
  limit: Joi.number().integer().min(1).max(100).default(20),
});

const createBodySchema = Joi.object({
  studentName: text(2, 100).required(),
  department: text(2, 100).required(),
  batchYear: Joi.string().pattern(/^\d{4}$/).required(),
  companyName: text(2, 150).required(),
  quote: text(10, 500).required(),
  photoMediaId: mediaId,
  displayOrder: Joi.number().integer().min(0).max(9999),
  consentConfirmed: Joi.boolean(),
});

const updateBodySchema = Joi.object({
  studentName: text(2, 100),
  department: text(2, 100),
  batchYear: Joi.string().pattern(/^\d{4}$/),
  companyName: text(2, 150),
  quote: text(10, 500),
  photoMediaId: mediaId,
  displayOrder: Joi.number().integer().min(0).max(9999),
  consentConfirmed: Joi.boolean(),
}).min(1);

const statusBodySchema = Joi.object({
  action: Joi.string().valid("publish", "archive").required(),
});

module.exports = { idParamSchema, listQuerySchema, createBodySchema, updateBodySchema, statusBodySchema };
