const jwt = require("jsonwebtoken");
const { loadEnv } = require("../config/env");
const ApiError = require("../utils/ApiError");
const asyncHandler = require("../utils/asyncHandler");
const models = require("../models");
const { PROFILE_MODEL, ROLES } = require("../constants/roles");
const { USER } = require("../constants/statuses");

// Routes a user may call even when mustChangePassword is true.
const ALLOWED_WHEN_MUST_CHANGE = ["/auth/change-password", "/auth/me", "/auth/logout"];

/**
 * Verifies the Bearer token, loads the user (must be Active) and the profile.
 * Sets:
 *   req.user     = { id, role, email, mustChangePassword }
 *   req.profile  = profile document (student / company coordinator / faculty / coordinator / admin)
 *   req.profileId, and req.companyId for CompanyCoordinator
 * NEVER trust ids or roles sent in the request body. Use these instead.
 */
const authenticate = asyncHandler(async (req, res, next) => {
  const header = req.headers.authorization || "";
  const token = header.startsWith("Bearer ") ? header.slice(7) : null;
  if (!token) throw ApiError.unauthorized();

  let payload;
  try {
    payload = jwt.verify(token, loadEnv().jwtSecret);
  } catch (e) {
    throw ApiError.unauthorized("Session expired", "TOKEN_INVALID");
  }

  const user = await models.User.findById(payload.userId).lean();
  if (!user || user.status !== USER.ACTIVE) throw ApiError.unauthorized("Account not active", "ACCOUNT_INACTIVE");

  if (user.mustChangePassword && !ALLOWED_WHEN_MUST_CHANGE.some((p) => req.originalUrl.includes(p))) {
    throw ApiError.forbidden("Change your password first", "PASSWORD_CHANGE_REQUIRED");
  }

  req.user = { id: user._id, role: user.role, email: user.email, mustChangePassword: user.mustChangePassword };

  const Profile = models[PROFILE_MODEL[user.role]];
  req.profile = Profile ? await Profile.findOne({ userId: user._id }).lean() : null;
  req.profileId = req.profile ? req.profile._id : null;
  if (user.role === ROLES.COMPANY && req.profile) req.companyId = req.profile.companyId;
  next();
});

module.exports = { authenticate };
