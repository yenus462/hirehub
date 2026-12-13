const express = require("express");
const { apply, withdraw } = require("../controllers/applicationController");
const authenticate = require("../middleware/authenticate");
const requireRole = require("../middleware/requireRole");
const validate = require("../middleware/validate");
const { idParams } = require("../validators/common");
const { applyBody } = require("../validators/application");

const router = express.Router();

// One guard protects every route in this file: only logged-in seekers apply
router.use(authenticate, requireRole("SEEKER"));

router.post("/", validate({ body: applyBody }), apply);
router.post("/:id/withdraw", validate({ params: idParams }), withdraw);

module.exports = router;