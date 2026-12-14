const Joi = require("joi");
const { ROLES } = require("../constants/roles");
const ST = require("../constants/statuses");

const text = (min, max) => Joi.string().trim().min(min).max(max).pattern(/^[^<>]*$/).messages({ "string.pattern.base": "{{#label}} must not contain < or >" });
const page = Joi.number().integer().min(1).max(10000).default(1);
const limit = Joi.number().integer().min(1).max(100).default(20);
const reason = text(5, 300).required();
const date = Joi.string().pattern(/^\d{4}-\d{2}-\d{2}$/);

const userId = Joi.object({ id: Joi.string().pattern(/^U\d{3,}$/).required() });
const companyId = Joi.object({ id: Joi.string().pattern(/^C\d{3,}$/).required() });
const ojtId = Joi.object({ ojtId: Joi.string().pattern(/^AJ\d{3,}$/).required() });
const certId = Joi.object({ id: Joi.string().pattern(/^CERT-\d{4,}$/).required() });

const userList = Joi.object({
  role: Joi.string().valid(...Object.values(ROLES)),
  status: Joi.string().valid(...Object.values(ST.USER)),
  q: Joi.string().trim().max(80),
  page, limit,
});

// Only the three internal roles are created by the admin (students and companies register themselves).
const createUser = Joi.object({
  role: Joi.string().valid(ROLES.MENTOR, ROLES.COORDINATOR, ROLES.ADMIN).required(),
  email: Joi.string().trim().lowercase().email({ tlds: { allow: false } }).max(120).required(),
  name: text(2, 100).required(),
  department: text(2, 80),
  designation: text(2, 80),
});

const patchUser = Joi.object({
  action: Joi.string().valid("suspend", "reactivate", "delete").required(),
  reason: text(3, 300),
});

const exportType = Joi.object({ type: Joi.string().valid("users", "applications", "ojt", "evaluations").required() });

const putSettings = Joi.object({
  requiredHours: Joi.number().integer().min(1).max(1000),
  dailyMaxHours: Joi.number().integer().min(1).max(8),
  mentorLimit: Joi.number().integer().min(1).max(100),
  passMark: Joi.number().integer().min(0).max(100),
  offerValidityDays: Joi.number().integer().min(1).max(60),
  academicYear: Joi.string().pattern(/^\d{4}-\d{2}$/),
  reason,
}).or("requiredHours", "dailyMaxHours", "mentorLimit", "passMark", "offerValidityDays", "academicYear");

const auditQuery = Joi.object({
  action: Joi.string().trim().max(80),
  entity: Joi.string().trim().max(60),
  actor: Joi.string().pattern(/^U\d{3,}$/),
  from: date, to: date,
  page, limit,
});

const reasonBody = Joi.object({ reason });

module.exports = { userId, companyId, ojtId, certId, userList, createUser, patchUser, exportType, putSettings, auditQuery, reasonBody };
