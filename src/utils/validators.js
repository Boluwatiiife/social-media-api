const { body } = require("express-validator");

const signupValidator = [
  body("first_name").trim().notEmpty().withMessage("First name is required"),
  body("last_name").trim().notEmpty().withMessage("Last name is required"),
  body("username")
    .trim()
    .notEmpty()
    .withMessage("Username is required")
    .isAlphanumeric()
    .withMessage("Username must be alphanumeric"),
  body("email").trim().isEmail().withMessage("Vaild email is required"),
  body("password")
    .isLength({ min: 6 })
    .withMessage("Password must be at least 6 characters"),
];

const loginValidator = [
  body("email").trim().isEmail().withMessage("Valid email is required"),
  body("email").notEmpty().withMessage("Password is required"),
];

const postValidator = [
  body("title").trim().notEmpty().withMessage("Title is required"),
  body("content").trim().notEmpty().withMessage("Content is required"),
  body("tags").optional().isArray().withMessage("Tags must be an array"),
];

const commentValidator = [
  body("content")
    .trim()
    .notEmpty()
    .withMessage("Comment content is required")
    .isLength({ max: 500 })
    .withMessage("Comment cannot exceed 500 characters"),
];

module.exports = {
  signupValidator,
  loginValidator,
  postValidator,
  commentValidator,
};
