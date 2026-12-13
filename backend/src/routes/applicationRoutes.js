const express = require("express");
const { listMine, getForJob, getOne, apply, withdraw } = require("../controllers/applicationController");
const authenticate = require("../middleware/authenticate");
const requireRole = require("../middleware/requireRole");
const validate = require("../middleware/validate");
const { idParams } = require("../validators/common");
const { applyBody, myApplicationsQuery, jobIdParams } = require("../validators/application");

const router = express.Router();

// One guard protects every route in this file: only logged-in seekers reach their applications
router.use(authenticate, requireRole("SEEKER"));

router.get("/", validate({ query: myApplicationsQuery }), listMine);
router.post("/", validate({ body: applyBody }), apply);

// "by-job" must come before "/:id", so it is never read as an application id
router.get("/by-job/:jobId", validate({ params: jobIdParams }), getForJob);

router.get("/:id", validate({ params: idParams }), getOne);
router.post("/:id/withdraw", validate({ params: idParams }), withdraw);

module.exports = router;