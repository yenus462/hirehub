const companyService = require("../services/companyService");

// GET /api/recruiter/profile
async function getProfile(req, res) {
  res.json({ profile: await companyService.getRecruiterProfile(req.user.id) });
}

// PUT /api/recruiter/profile
async function updateProfile(req, res) {
  res.json({ profile: await companyService.updateRecruiterProfile(req.user.id, req.validated.body) });
}

// POST /api/recruiter/company
async function createCompany(req, res) {
  res.status(201).json({ company: await companyService.createCompany(req.user.id, req.validated.body) });
}

// PUT /api/recruiter/company
async function updateCompany(req, res) {
  res.json({ company: await companyService.updateCompany(req.user.id, req.validated.body) });
}

// POST /api/recruiter/company/logo  (multipart form, field "logo")
async function uploadLogo(req, res) {
  res.json({ company: await companyService.setLogo(req.user.id, req.file.buffer) });
}

// DELETE /api/recruiter/company/logo
async function removeLogo(req, res) {
  res.json({ company: await companyService.removeLogo(req.user.id) });
}

module.exports = { getProfile, updateProfile, createCompany, updateCompany, uploadLogo, removeLogo };