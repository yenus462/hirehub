const express = require("express");
const { listJobs, getJob } = require("../controllers/publicJobController");
const optionalAuthenticate = require("../middleware/optionalAuthenticate");
const validate = require("../middleware/validate");
const { idParams } = require("../validators/common");
const { jobSearchQuery } = require("../validators/jobSearch");

const router = express.Router();

// Public. A logged-in seeker additionally gets the "saved" flag.
router.get("/", optionalAuthenticate, validate({ query: jobSearchQuery }), listJobs);
router.get("/:id", optionalAuthenticate, validate({ params: idParams }), getJob);

module.exports = router;