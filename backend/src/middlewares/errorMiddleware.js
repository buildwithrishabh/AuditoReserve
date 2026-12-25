const logger = require("../config/logger");
const { Sentry } = require("../config/sentry");

// 404 handler for undefined routes
const notFound = (req, res) => {
  res.status(404).json({
    success: false,
    message: `Route not found: ${req.method} ${req.originalUrl}`,
  });
};

// Global error handler
const errorHandler = (err, req, res, next) => {
  logger.error("Unhandled error:", {
    requestId: req.id,
    method: req.method,
    url: req.originalUrl,
    message: err.message,
    stack: err.stack,
  });

  // Catch Zod Validation Error
  if (err.name === "ZodError" || err.issues) {
    const issues = err.issues || err.errors || [];
    const message = issues[0]?.message || "Validation failed";
    return res.status(400).json({
      success: false,
      message,
      errors: issues.map((val) => ({
        field: val.path?.join("."),
        message: val.message,
      })),
    });
  }

  // Catch Mongoose Invalid ObjectID (CastError)
  if (err.name === "CastError") {
    return res.status(400).json({
      success: false,
      message: `Invalid resource identifier: ${err.value}`,
    });
  }

  // Catch Mongoose Validation Error
  if (err.name === "ValidationError") {
    const messages = Object.values(err.errors || {}).map((val) => val.message);
    return res.status(400).json({
      success: false,
      message: messages.join(", ") || "Validation failed",
    });
  }

  // Catch Duplicate Key Error (MongoDB E11000)
  if (err.code === 11000) {
    const field = Object.keys(err.keyValue || {})[0];
    return res.status(409).json({
      success: false,
      message: `Duplicate entry for ${field || "field"}. Already exists.`,
    });
  }

  // Catch JWT verification / expiration errors
  if (err.name === "JsonWebTokenError" || err.name === "TokenExpiredError") {
    return res.status(401).json({
      success: false,
      message: "Invalid or expired token",
    });
  }

  // Catch Multer limit / field errors
  if (err.code === "LIMIT_FILE_SIZE") {
    return res.status(400).json({
      success: false,
      message: "File size exceeds the 5MB limit",
    });
  }
  if (err.code === "LIMIT_UNEXPECTED_FILE") {
    return res.status(400).json({
      success: false,
      message: "Too many files uploaded. Maximum allowed is 5.",
    });
  }

  const statusCode = err.status || 500;
  if (statusCode >= 500) {
    Sentry.captureException(err, {
      tags: { requestId: req.id },
      extra: { method: req.method, url: req.originalUrl },
    });
  }

  res.status(statusCode).json({
    success: false,
    requestId: req.id,
    message:
      process.env.NODE_ENV === "production"
        ? "Internal server error"
        : err.message,
  });
};

module.exports = {
  notFound,
  errorHandler,
};
