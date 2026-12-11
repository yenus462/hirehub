const savedJobService = require("../services/savedJobService");

// GET /api/saved-jobs
async function listSaved(req, res) {
  res.json(await savedJobService.listSaved(req.user.id, req.validated.query));
}

// PUT /api/saved-jobs/:id
async function saveJob(req, res) {
  res.json(await savedJobService.saveJob(req.user.id, req.validated.params.id));
}

// DELETE /api/saved-jobs/:id
async function unsaveJob(req, res) {
  res.json(await savedJobService.unsaveJob(req.user.id, req.validated.params.id));
}

module.exports = { listSaved, saveJob, unsaveJob };