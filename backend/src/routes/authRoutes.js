const express = require("express");
const { register, login, me } = require("../controllers/authController");
const authenticate = require("../middleware/authenticate");
const validate = require("../middleware/validate");
const { authLimiter } = require("../middleware/rateLimiters");
const { registerBody, loginBody } = require("../validators/auth");

const router = express.Router();

// A strict rate limit protects against password guessing
router.post("/register", authLimiter, validate({ body: registerBody }), register);
router.post("/login", authLimiter, validate({ body: loginBody }), login);

// Needs a valid token
router.get("/me", authenticate, me);

module.exports = router;