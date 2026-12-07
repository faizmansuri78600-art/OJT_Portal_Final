const ApiError = require("../utils/ApiError");

// authorize(ROLES.STUDENT, ROLES.ADMIN) -> only these roles pass. Always use after authenticate.
const authorize = (...roles) => (req, res, next) => {
  if (!req.user) return next(ApiError.unauthorized());
  if (!roles.includes(req.user.role)) return next(ApiError.forbidden());
  next();
};

module.exports = { authorize };
