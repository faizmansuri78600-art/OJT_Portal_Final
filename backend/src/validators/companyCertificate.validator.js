const Joi = require("joi");

// The issue endpoint takes no body: everything comes from the database and the token.
const emptyBodySchema = Joi.object({}).options({ allowUnknown: false });

module.exports = { emptyBodySchema };
