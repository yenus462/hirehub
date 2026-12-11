const publicJobService = require("../services/publicJobService");
const relatedJobService = require("../services/relatedJobService");

// GET /api/jobs   (search, filters, sorting, pagination)
async function listJobs(req, res) {
  res.json(await publicJobService.listJobs(req.validated.query, req.user));
}

// GET /api/jobs/:id
async function getJob(req, res) {
  res.json({ job: await publicJobService.getJob(req.validated.params.id, req.user) });
}

// GET /api/jobs/:id/related
async function getRelatedJobs(req, res) {
  res.json({ jobs: await relatedJobService.getRelatedJobs(req.validated.params.id, req.user) });
}

module.exports = { listJobs, getJob, getRelatedJobs };