const analyticsService = require("../services/recruiterAnalyticsService");

// GET /api/recruiter/analytics
async function getOverview(req, res) {
  res.json({ analytics: await analyticsService.getOverview(req.user.id, req.validated.query.days) });
}

module.exports = { getOverview };