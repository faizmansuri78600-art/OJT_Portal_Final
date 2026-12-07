const logger = require("../utils/logger");

// 404 for unknown routes
const notFound = (req, res) =>
  res.status(404).json({ success: false, data: null, message: "Route not found", code: "NOT_FOUND" });

// Client gets a safe message. Server logs the full error. No stack or database text to the client.
// eslint-disable-next-line no-unused-vars
const errorHandler = (err, req, res, next) => {
  const status = err.status || 500;
  if (status >= 500) logger.error(req.method, req.originalUrl, err);
  const safe = status >= 500 ? "Something went wrong" : err.message;
  res.status(status).json({ success: false, data: null, message: safe, code: err.code || "ERROR" });
};

module.exports = { notFound, errorHandler };
