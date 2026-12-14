// OWNER: Sameer. Joi schemas for attendance, diary, reports and company attendance. Unknown fields are rejected.
const Joi = require("joi");
const ST = require("../constants/statuses");

const realDate = Joi.string()
  .pattern(/^\d{4}-\d{2}-\d{2}$/)
  .custom((v, helpers) => {
    const d = new Date(v + "T00:00:00Z");
    return Number.isNaN(d.getTime()) || d.toISOString().slice(0, 10) !== v ? helpers.error("any.invalid") : v;
  })
  .messages({ "string.pattern.base": "{{#label}} must be in YYYY-MM-DD format", "any.invalid": "{{#label}} is not a real date" });

const halfHours = Joi.number()
  .min(0)
  .max(24)
  .custom((v, helpers) => ((v * 2) % 1 === 0 ? v : helpers.error("any.invalid")))
  .messages({ "any.invalid": "{{#label}} must be a whole or half number (for example 4 or 4.5)" });

const attStatus = Joi.string().valid(...Object.values(ST.ATT));
const page = Joi.number().integer().min(1).default(1);
const limit = (def, max) => Joi.number().integer().min(1).max(max).default(def);

const attendanceId = Joi.object({ id: Joi.string().hex().length(24).required() });
const diaryId = Joi.object({ id: Joi.string().pattern(/^WR\d{3,}$/).required() });
const certificateId = Joi.object({ id: Joi.string().pattern(/^CERT-\d{4,}$/).required() });

const createAttendance = Joi.object({
  status: attStatus.required(),
  hoursLogged: halfHours.required(),
  taskNote: Joi.string().trim().max(300).allow("").default(""),
});

const updateAttendance = Joi.object({
  status: attStatus,
  hoursLogged: halfHours,
  taskNote: Joi.string().trim().max(300).allow(""),
}).min(1);

const attendanceMineQuery = Joi.object({
  page, limit: limit(31, 100), from: realDate, to: realDate,
  approvalStatus: Joi.string().valid(...Object.values(ST.APPROVAL)),
});

const longText = (max) => Joi.string().trim().max(max).allow("");
const createDiary = Joi.object({
  weekNumber: Joi.number().integer().min(1).max(60).required(),
  taskAssigned: Joi.string().trim().min(1).max(1000).required(),
  workCompleted: longText(2000),
  learnings: longText(1000),
  challenges: longText(1000),
});
const updateDiary = Joi.object({
  taskAssigned: Joi.string().trim().min(1).max(1000),
  workCompleted: longText(2000),
  learnings: longText(1000),
  challenges: longText(1000),
});

const companyAttendanceQuery = Joi.object({
  page, limit: limit(100, 200), from: realDate, to: realDate,
  approvalStatus: Joi.string().valid(...Object.values(ST.APPROVAL)).default(ST.APPROVAL.PENDING),
  ojtId: Joi.string().pattern(/^AJ\d{3,}$/),
  studentId: Joi.string().pattern(/^S\d{4,}$/),
});

const reviewAttendance = Joi.object({
  action: Joi.string().valid("approve", "reject").required(),
  reason: Joi.when("action", {
    is: "reject",
    then: Joi.string().trim().min(3).max(300).required(), // R12
    otherwise: Joi.forbidden(),
  }),
});

const addMissedAttendance = Joi.object({
  ojtId: Joi.string().pattern(/^AJ\d{3,}$/).required(),
  date: realDate.required(),
  status: attStatus.required(),
  hoursLogged: halfHours.required(),
  taskNote: Joi.string().trim().min(3).max(300).required(),
});

module.exports = {
  attendanceId, diaryId, certificateId, createAttendance, updateAttendance, attendanceMineQuery,
  createDiary, updateDiary, companyAttendanceQuery, reviewAttendance, addMissedAttendance,
};
