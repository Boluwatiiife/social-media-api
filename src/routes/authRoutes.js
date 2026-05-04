const express = require("express");
const router = express.Router();
const { signup, login } = require("../controllers/authController");
const { signupValidator, loginValidator } = require("../utils/validators");
const validate = require("../utils/validate");

router.post("/signup", signupValidator, validate, signup);
router.post("/login", loginValidator, validate, login);

module.exports = router;
