const companyService = require("../services/companyService");

// GET /api/companies   (?search= &page= &pageSize=)
async function listCompanies(req, res) {
  res.json(await companyService.listCompanies(req.validated.query));
}

// GET /api/companies/:slug
async function getCompany(req, res) {
  res.json({ company: await companyService.getCompanyBySlug(req.validated.params.slug) });
}

module.exports = { listCompanies, getCompany };