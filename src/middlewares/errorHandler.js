// global error handler

const { errorResponse } = require("../utils/apiResponse");

const errorHandler = (err, req, res, next) => {
  console.error(err.stack);

  // mongoose validation error
  if (err.name === "ValidationError") {
    const message = Object.values(err.errors)
      .map((e) => e.message)
      .join(", ");
    return errorResponse(res, 400, "Validation error", message);
  }

  // JWT error
  if (err.name === "JsonWebTokenError") {
    return errorResponse(res, 401, "Invalid token");
  }

  if (err.name === "TokenExpiredError") {
    return errorResponse(res, 401, "Token Expired");
  }

  return errorResponse(
    res,
    err.statusCode || 500,
    err.message || "Internal server error",
  );
};

module.exports = errorHandler;
