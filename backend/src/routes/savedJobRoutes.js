const express = require("express");
const { listSaved, saveJob, unsaveJob } = require("../controllers/savedJobController");
const authenticate = require("../middleware/authenticate");
const requireRole = require("../middleware/requireRole");
const validate = require("../middleware/validate");
const { idParams, paginationQuery } = require("../validators/common");

const router = express.Router();

// One guard protects every route in this file: only logged-in seekers have saved jobs
router.use(authenticate, requireRole("SEEKER"));

router.get("/", validate({ query: paginationQuery }), listSaved);
router.put("/:id", validate({ params: idParams }), saveJob);
router.delete("/:id", validate({ params: idParams }), unsaveJob);

module.exports = router;