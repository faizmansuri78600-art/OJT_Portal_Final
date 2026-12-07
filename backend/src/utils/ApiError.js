class ApiError extends Error {
  constructor(status, message, code) {
    super(message);
    this.status = status;
    this.code = code || "ERROR";
  }
  static badRequest(msg, code) { return new ApiError(400, msg, code || "VALIDATION"); }
  static unauthorized(msg, code) { return new ApiError(401, msg || "Not logged in", code || "UNAUTHORIZED"); }
  static forbidden(msg, code) { return new ApiError(403, msg || "Not allowed", code || "FORBIDDEN"); }
  static notFound(msg, code) { return new ApiError(404, msg || "Not found", code || "NOT_FOUND"); }
  static conflict(msg, code) { return new ApiError(409, msg || "Conflict", code || "CONFLICT"); }
}

module.exports = ApiError;
