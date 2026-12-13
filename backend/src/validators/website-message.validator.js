// Joi schemas for contact messages (W26 to W28). Unknown fields are rejected.
const Joi = require("joi");

const listQuery = Joi.object({
  status: Joi.string().valid("New", "Read", "Replied", "Closed"),
  page: Joi.number().integer().min(1).default(1),
  limit: Joi.number().integer().min(1).max(100).default(20),
});

const idParam = Joi.object({ id: Joi.string().pattern(/^CM\d+$/).required() });

// Admin may only move a message forward to Replied or Closed. "Read" is set by opening it, "New" never comes back (S61).
const updateBody = Joi.object({
  status: Joi.string().valid("Replied", "Closed"),
  internalNote: Joi.string().trim().max(1000).allow("", null),
}).min(1);

module.exports = { listQuery, idParam, updateBody };
