const recommendationService = require("../services/recommendationService");

// GET /api/recommendations
async function getRecommendations(req, res) {
  res.json(await recommendationService.getRecommendations(req.user, req.validated.query.limit));
}

module.exports = { getRecommendations };