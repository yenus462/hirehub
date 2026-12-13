const applicationService = require("../services/applicationService");

// GET /api/applications
async function listMine(req, res) {
  res.json(await applicationService.listMine(req.user.id, req.validated.query));
}

// GET /api/applications/by-job/:jobId
async function getForJob(req, res) {
  res.json({ application: await applicationService.getForJob(req.user.id, req.validated.params.jobId) });
}

// GET /api/applications/:id
async function getOne(req, res) {
  res.json({ application: await applicationService.getOwnApplication(req.user.id, req.validated.params.id) });
}

// POST /api/applications
async function apply(req, res) {
  res.status(201).json({ application: await applicationService.apply(req.user, req.validated.body) });
}

// POST /api/applications/:id/withdraw
async function withdraw(req, res) {
  res.json({ application: await applicationService.withdraw(req.user, req.validated.params.id) });
}

module.exports = { listMine, getForJob, getOne, apply, withdraw };