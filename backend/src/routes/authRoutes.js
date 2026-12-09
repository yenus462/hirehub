const express = require("express");
const { register, login } = require("../controllers/authController");
const validate = require("../middleware/validate");
const { authLimiter } = require("../middleware/rateLimiters");
const { registerBody, loginBody } = require("../validators/auth");

const router = express.Router();

// A strict rate limit protects against password guessing
router.post("/register", authLimiter, validate({ body: registerBody }), register);
router.post("/login", authLimiter, validate({ body: loginBody }), login);

module.exports = router;