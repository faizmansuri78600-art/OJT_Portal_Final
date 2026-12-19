const Joi = require("joi");
const ST = require("../constants/statuses");

// check({ params, query, body }) -> 400 on any invalid or unknown field.
// Valid query values are written back to req.query (defaults applied, numbers converted).
const check = (schemas) => (req, res, next) => {
  for (const part of ["params", "query", "body"]) {
    const schema = schemas[part] || Joi.object({});
    const { error, value } = schema.validate(req[part] || {}, { convert: true });
    if (error) {
      return res.status(400).json({
        success: false,
        data: null,
        message: error.details[0].message,
        code: "VALIDATION_ERROR",
      });
    }
    if (part === "query") {
      Object.defineProperty(req, "query", { value, writable: true, configurable: true, enumerable: true });
    } else {
      req[part] = value;
    }
  }
  return next();
};

// Endpoints that take no input at all (unknown query/body fields are rejected).
const noInput = check({});

// Step 2: GET /coordinator/students?verificationStatus=Pending&page=1&limit=20
const studentListQuery = check({
  query: Joi.object({
    verificationStatus: Joi.string().valid(...Object.values(ST.STUDENT)),
    page: Joi.number().integer().min(1).default(1),
    limit: Joi.number().integer().min(1).max(100).default(20),
  }),
});

// Step 3: PATCH /coordinator/students/:id/verify   body: { action: "Verify" | "Reject", reason }
const studentVerifyInput = check({
  params: Joi.object({ id: Joi.string().pattern(/^S\d+$/).required() }),
  body: Joi.object({
    action: Joi.string().valid("Verify", "Reject").required(),
    reason: Joi.when("action", {
      is: "Reject",
      then: Joi.string().trim().min(3).max(300).required(),
      otherwise: Joi.forbidden(),
    }),
  }),
});

// Step 4: GET /coordinator/companies?approvalStatus=Pending&page=1&limit=20
const companyListQuery = check({
  query: Joi.object({
    approvalStatus: Joi.string().valid(...Object.values(ST.COMPANY)),
    page: Joi.number().integer().min(1).default(1),
    limit: Joi.number().integer().min(1).max(100).default(20),
  }),
});

// Step 5: PATCH /coordinator/companies/:id/decision   body: { decision: "Approve" | "Reject" | "Suspend", reason }
const companyDecisionInput = check({
  params: Joi.object({ id: Joi.string().pattern(/^C\d+$/).required() }),
  body: Joi.object({
    decision: Joi.string().valid("Approve", "Reject", "Suspend").required(),
    reason: Joi.when("decision", {
      switch: [
        { is: "Reject", then: Joi.string().trim().min(3).max(300).required() },
        { is: "Suspend", then: Joi.string().trim().min(3).max(300) },
      ],
      otherwise: Joi.forbidden(),
    }),
  }),
});

// Step A (6): GET /coordinator/pending-assignments?page=1&limit=20
const pagedQuery = check({
  query: Joi.object({
    page: Joi.number().integer().min(1).default(1),
    limit: Joi.number().integer().min(1).max(100).default(20),
  }),
});

// Step B (8): POST /coordinator/mentor-assignments   body: { applicationId, facultyId }
const assignMentorInput = check({
  body: Joi.object({
    applicationId: Joi.string().pattern(/^AP\d+$/).required(),
    facultyId: Joi.string().pattern(/^F\d+$/).required(),
  }),
});

// Step B (9): PATCH /coordinator/mentor-assignments/:ojtId   body: { facultyId, reason }
const reassignMentorInput = check({
  params: Joi.object({ ojtId: Joi.string().pattern(/^AJ\d+$/).required() }),
  body: Joi.object({
    facultyId: Joi.string().pattern(/^F\d+$/).required(),
    reason: Joi.string().trim().min(3).max(300).required(),
  }),
});

// Step C (10): GET /coordinator/ojt?department=BCA&companyId=C001&facultyId=F001&status=Ongoing&page=1&limit=20
const ojtListQuery = check({
  query: Joi.object({
    department: Joi.string().trim().max(100),
    companyId: Joi.string().pattern(/^C\d+$/),
    facultyId: Joi.string().pattern(/^F\d+$/),
    status: Joi.string().valid(...Object.values(ST.OJT)),
    page: Joi.number().integer().min(1).default(1),
    limit: Joi.number().integer().min(1).max(100).default(20),
  }),
});

// Step C (11): PATCH /coordinator/ojt/:id
//   { action: "extend", endDate: "YYYY-MM-DD" } | { action: "terminate", reason } | { action: "cancel", reason? }
const ojtUpdateInput = check({
  params: Joi.object({ id: Joi.string().pattern(/^AJ\d+$/).required() }),
  body: Joi.object({
    action: Joi.string().valid("extend", "terminate", "cancel").required(),
    endDate: Joi.when("action", {
      is: "extend",
      then: Joi.string().pattern(/^\d{4}-\d{2}-\d{2}$/).required(),
      otherwise: Joi.forbidden(),
    }),
    reason: Joi.when("action", {
      switch: [
        { is: "terminate", then: Joi.string().trim().min(3).max(300).required() },
        { is: "cancel", then: Joi.string().trim().min(3).max(300) },
      ],
      otherwise: Joi.forbidden(),
    }),
  }),
});

// Step C (12): GET /coordinator/termination-requests?status=Pending&page=1&limit=20
const terminationRequestsQuery = check({
  query: Joi.object({
    status: Joi.string().valid("Pending", "Approved", "Declined"),
    page: Joi.number().integer().min(1).default(1),
    limit: Joi.number().integer().min(1).max(100).default(20),
  }),
});

// Step D (13): GET /coordinator/results?resultStatus=Ready&page=1&limit=20
const resultsListQuery = check({
  query: Joi.object({
    resultStatus: Joi.string().valid(ST.RESULT.READY, ST.RESULT.FINALIZED),
    page: Joi.number().integer().min(1).default(1),
    limit: Joi.number().integer().min(1).max(100).default(20),
  }),
});

// Step D (14): POST /coordinator/results/:ojtId/finalize   (no body: the server calculates everything)
const finalizeResultInput = check({
  params: Joi.object({ ojtId: Joi.string().pattern(/^AJ\d+$/).required() }),
});

// Step E (15): GET /coordinator/reports?department=BCA&companyId=C001&facultyId=F001&status=Completed&from=2026-08-01&to=2026-12-31&format=json|csv|pdf
// from / to filter the placement startDate (inclusive). page and limit only apply to format=json.
const reportsQuery = check({
  query: Joi.object({
    department: Joi.string().trim().max(100),
    companyId: Joi.string().pattern(/^C\d+$/),
    facultyId: Joi.string().pattern(/^F\d+$/),
    status: Joi.string().valid(...Object.values(ST.OJT)),
    from: Joi.string().pattern(/^\d{4}-\d{2}-\d{2}$/),
    to: Joi.string().pattern(/^\d{4}-\d{2}-\d{2}$/),
    format: Joi.string().valid("json", "csv", "pdf").default("json"),
    page: Joi.number().integer().min(1).default(1),
    limit: Joi.number().integer().min(1).max(100).default(20),
  }),
});

// Later steps add their schemas here and export them.
module.exports = { check, noInput, studentListQuery, studentVerifyInput, companyListQuery, companyDecisionInput, pagedQuery, assignMentorInput, reassignMentorInput, ojtListQuery, ojtUpdateInput, terminationRequestsQuery, resultsListQuery, finalizeResultInput, reportsQuery };
