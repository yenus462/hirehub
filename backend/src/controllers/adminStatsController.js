const adminStatsService = require("../services/adminStatsService");

// GET /api/admin/stats
async function getStats(req, res) {
  res.json({ stats: await adminStatsService.getStats(req.validated.query.days) });
}

module.exports = { getStats };