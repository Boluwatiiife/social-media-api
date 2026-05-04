const { validationResult } = require("express-validator");
const { errorResponse } = require("./apiResponse");

const validate = (req, res, next) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return errorResponse(
      res,
      400,
      "Validation failed",
      errors.array().map((e) => e.msg),
    );
  }
  next();
};

module.exports = validate;
