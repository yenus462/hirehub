const applicationService = require("../services/applicationService");

// POST /api/applications
async function apply(req, res) {
  res.status(201).json({ application: await applicationService.apply(req.user, req.validated.body) });
}

// POST /api/applications/:id/withdraw
async function withdraw(req, res) {
  res.json({ application: await applicationService.withdraw(req.user, req.validated.params.id) });
}

module.exports = { apply, withdraw };