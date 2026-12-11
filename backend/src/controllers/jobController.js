const jobService = require("../services/jobService");

// GET /api/recruiter/jobs
async function listMyJobs(req, res) {
  res.json(await jobService.listMyJobs(req.user.id, req.validated.query));
}

// GET /api/recruiter/jobs/:id
async function getMyJob(req, res) {
  res.json({ job: await jobService.getMyJob(req.user.id, req.validated.params.id) });
}

// POST /api/recruiter/jobs
async function createJob(req, res) {
  res.status(201).json({ job: await jobService.createJob(req.user.id, req.validated.body) });
}

// PUT /api/recruiter/jobs/:id
async function updateJob(req, res) {
  res.json({ job: await jobService.updateJob(req.user.id, req.validated.params.id, req.validated.body) });
}

// PATCH /api/recruiter/jobs/:id/status
async function changeStatus(req, res) {
  res.json({ job: await jobService.changeStatus(req.user.id, req.validated.params.id, req.validated.body.action) });
}

// DELETE /api/recruiter/jobs/:id
async function deleteJob(req, res) {
  await jobService.deleteJob(req.user.id, req.validated.params.id);
  res.json({ message: "Job deleted." });
}

module.exports = { listMyJobs, getMyJob, createJob, updateJob, changeStatus, deleteJob };