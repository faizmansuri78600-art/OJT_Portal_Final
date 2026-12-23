const Joi = require("joi");
const { ROLES } = require("../constants/roles");

// Plain text only: angle brackets are rejected so no HTML can be stored.
const text = (min, max) => Joi.string().trim().min(min).max(max).pattern(/^[^<>]*$/).messages({ "string.pattern.base": "{{#label}} must not contain < or >" });
const email = Joi.string().trim().lowercase().email({ tlds: { allow: false } }).max(120);
const password = Joi.string()
  .min(8).max(72)
  .pattern(/[A-Za-z]/)
  .pattern(/\d/)
  .messages({ "string.pattern.base": "Password must contain at least one letter and one number" });
const token = Joi.string().hex().length(64);

const forStudent = (schema) => schema.when("role", { is: ROLES.STUDENT, then: Joi.required(), otherwise: Joi.forbidden() });
const forStudentOptional = (schema) => schema.when("role", { is: ROLES.STUDENT, then: Joi.optional(), otherwise: Joi.forbidden() });
const forCompany = (schema, required) =>
  schema.when("role", { is: ROLES.COMPANY, then: required ? Joi.required() : Joi.optional(), otherwise: Joi.forbidden() });

// role whitelist: only Student and CompanyCoordinator can register themselves
const register = Joi.object({
  role: Joi.string().valid(ROLES.STUDENT, ROLES.COMPANY).required(),
  email: email.required(),
  password: password.required(),
  name: text(2, 100).required(),
  rollNumber: forStudent(Joi.string().trim().uppercase().pattern(/^[A-Z0-9\-\/]{3,30}$/)),
  department: forStudent(text(2, 80)),
  // Optional details from the registration wizard. phone is accepted for students and companies.
  phone: Joi.string().trim().pattern(/^[0-9]{7,15}$/).messages({ "string.pattern.base": "Phone must be 7 to 15 digits" }),
  dateOfBirth: forStudentOptional(Joi.date().iso().min("1950-01-01").max("now")),
  gender: forStudentOptional(Joi.string().valid("Male", "Female", "Other")),
  address: forStudentOptional(text(5, 200)),
  year: forStudentOptional(Joi.string().valid("First Year", "Second Year", "Third Year")),
  companyName: forCompany(text(2, 120), true),
  designation: forCompany(text(2, 80), false),
  street: forCompany(text(1, 150), false),
  city: forCompany(text(1, 80), false),
  state: forCompany(text(1, 80), false),
  zipCode: forCompany(Joi.string().trim().pattern(/^[0-9A-Za-z\- ]{3,12}$/), false),
  website: forCompany(Joi.string().trim().uri({ scheme: ["http", "https"] }).max(200), false),
  description: forCompany(text(1, 1000), false),
  companyType: forCompany(text(2, 60), false),
  industry: forCompany(text(2, 80), false),
  companySize: forCompany(text(2, 40), false),
  registrationNumber: forCompany(text(2, 60), false),
});

const login = Joi.object({ email: email.required(), password: Joi.string().min(1).max(72).required() });
const verifyEmailParams = Joi.object({ token: token.required() });
const emailOnly = Joi.object({ email: email.required() });
const resetPassword = Joi.object({ token: token.required(), newPassword: password.required() });
const changePassword = Joi.object({ oldPassword: Joi.string().min(1).max(72).required(), newPassword: password.required() });

module.exports = { register, login, verifyEmailParams, emailOnly, resetPassword, changePassword };
