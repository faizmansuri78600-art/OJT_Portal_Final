const Joi = require("joi");

const mediaIdParam = Joi.object({ id: Joi.string().pattern(/^MF\d+$/).required() });
const uploadBody = Joi.object({ altText: Joi.string().trim().max(200).allow("") });

module.exports = { mediaIdParam, uploadBody };
