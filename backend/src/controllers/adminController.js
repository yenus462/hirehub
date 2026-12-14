const adminUserService = require("../services/adminUserService");
const adminCompanyService = require("../services/adminCompanyService");

// GET /api/admin/users
async function listUsers(req, res) {
  res.json(await adminUserService.listUsers(req.validated.query));
}

// GET /api/admin/users/:id
async function getUser(req, res) {
  res.json({ user: await adminUserService.getUser(req.validated.params.id) });
}

// GET /api/admin/companies
async function listCompanies(req, res) {
  res.json(await adminCompanyService.listCompanies(req.validated.query));
}

// GET /api/admin/companies/:id
async function getCompany(req, res) {
  res.json({ company: await adminCompanyService.getCompany(req.validated.params.id) });
}

// DELETE /api/admin/companies/:id/logo
async function removeCompanyLogo(req, res) {
  res.json(await adminCompanyService.removeLogo(req.validated.params.id));
}

module.exports = { listUsers, getUser, listCompanies, getCompany, removeCompanyLogo };