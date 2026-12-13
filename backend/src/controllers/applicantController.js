const applicantService = require("../services/applicantService");

// GET /api/recruiter/jobs/:id/applicants
async function listApplicants(req, res) {
  res.json(await applicantService.listApplicants(req.user.id, req.validated.params.id, req.validated.query));
}

// GET /api/recruiter/applications/:id
async function getApplicant(req, res) {
  res.json({ application: await applicantService.getApplicant(req.user.id, req.validated.params.id) });
}

// PATCH /api/recruiter/applications/:id/status
async function updateStatus(req, res) {
  res.json({ application: await applicantService.updateStatus(req.user.id, req.validated.params.id, req.validated.body.status) });
}

// PUT /api/recruiter/applications/:id/note
async function setNote(req, res) {
  res.json({ application: await applicantService.setNote(req.user.id, req.validated.params.id, req.validated.body.note) });
}

module.exports = { listApplicants, getApplicant, updateStatus, setNote };