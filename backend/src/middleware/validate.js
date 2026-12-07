const ApiError = require("../utils/ApiError");

// validate(JoiSchema, "body" | "query" | "params"). Unknown fields are rejected.
const validate = (schema, source = "body") => (req, res, next) => {
  const { error, value } = schema.validate(req[source], { abortEarly: false, stripUnknown: false });
  if (error) return next(ApiError.badRequest(error.details.map((d) => d.message).join("; ")));
  req[source] = value;
  next();
};

module.exports = { validate };
