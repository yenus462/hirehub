const express = require("express");
const { register, login, me } = require("../controllers/authController");
const { updateMe, changePassword } = require("../controllers/accountController");
const authenticate = require("../middleware/authenticate");
const validate = require("../middleware/validate");
const { authLimiter } = require("../middleware/rateLimiters");
const { registerBody, loginBody, updateMeBody, changePasswordBody } = require("../validators/auth");

const router = express.Router();

// A strict rate limit protects against password guessing
router.post("/register", authLimiter, validate({ body: registerBody }), register);
router.post("/login", authLimiter, validate({ body: loginBody }), login);

// Need a valid token
router.get("/me", authenticate, me);
router.patch("/me", authenticate, validate({ body: updateMeBody }), updateMe);
router.post("/change-password", authenticate, authLimiter, validate({ body: changePasswordBody }), changePassword);

module.exports = router;