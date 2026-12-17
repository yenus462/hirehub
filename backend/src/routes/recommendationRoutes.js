const express = require("express");
const { getRecommendations } = require("../controllers/recommendationController");
const authenticate = require("../middleware/authenticate");
const requireRole = require("../middleware/requireRole");
const validate = require("../middleware/validate");
const { recommendationsQuery } = require("../validators/recommendation");

const router = express.Router();

// Recommendations are for logged-in seekers only
router.use(authenticate, requireRole("SEEKER"));

router.get("/", validate({ query: recommendationsQuery }), getRecommendations);

module.exports = router;