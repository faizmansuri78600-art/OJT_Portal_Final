const Joi = require("joi");

const list = Joi.object({
  page: Joi.number().integer().min(1).max(10000).default(1),
  limit: Joi.number().integer().min(1).max(100).default(20),
  unread: Joi.boolean().default(false),
});
const idParams = Joi.object({ id: Joi.string().pattern(/^N\d{4,}$/).required() });

module.exports = { list, idParams };
