const express = require("express");
const { setUserStatus } = require("../controllers/accountController");
const authenticate = require("../middleware/authenticate");
const requireRole = require("../middleware/requireRole");
const validate = require("../middleware/validate");
const { idParams } = require("../validators/common");
const { accountStatusBody } = require("../validators/auth");

const router = express.Router();

// One guard protects every route in this file, so no admin route can be forgotten
router.use(authenticate, requireRole("ADMIN"));

router.patch("/users/:id/status", validate({ params: idParams, body: accountStatusBody }), setUserStatus);

module.exports = router;