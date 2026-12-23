const Joi = require("joi");

// Only these fields can be changed by the student (D3 / Safwan rules).
// rollNumber, isVerified, verificationStatus, verifiedByCoordinatorId, resumeUrl, userId and _id
// are not listed, so the validate() middleware rejects them with 400 (unknown field).
const updateStudentProfileSchema = Joi.object({
  name: Joi.string().trim().min(2).max(80),
  department: Joi.string().trim().min(2).max(80),
  year: Joi.string().trim().min(2).max(30),
  cgpa: Joi.number().min(0).max(10),
  phone: Joi.string()
    .trim()
    .pattern(/^[0-9]{7,15}$/)
    .messages({ "string.pattern.base": "Phone must be 7 to 15 digits" }),
  skills: Joi.array().items(Joi.string().trim().min(1).max(40)).max(20).unique(),
})
  .min(1)
  .options({ allowUnknown: false, abortEarly: false, stripUnknown: false });

module.exports = { updateStudentProfileSchema };
