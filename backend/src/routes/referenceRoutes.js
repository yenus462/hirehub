const express = require("express");
const { listCategories, listSkills } = require("../controllers/referenceController");
const validate = require("../middleware/validate");
const { skillsQuery } = require("../validators/job");

const router = express.Router();

// Public lists used by job forms and filters
router.get("/categories", listCategories);
router.get("/skills", validate({ query: skillsQuery }), listSkills);

module.exports = router;