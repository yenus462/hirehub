const adminJobService = require("../services/adminJobService");
const adminCategoryService = require("../services/adminCategoryService");

// GET /api/admin/jobs
async function listJobs(req, res) {
  res.json(await adminJobService.listJobs(req.validated.query));
}

// GET /api/admin/jobs/:id
async function getJob(req, res) {
  res.json({ job: await adminJobService.getJob(req.validated.params.id) });
}

// POST /api/admin/jobs/:id/remove
async function removeJob(req, res) {
  res.json({ job: await adminJobService.removeJob(req.validated.params.id, req.validated.body.reason) });
}

// POST /api/admin/jobs/:id/restore
async function restoreJob(req, res) {
  res.json({ job: await adminJobService.restoreJob(req.validated.params.id) });
}

// GET /api/admin/categories
async function listCategories(req, res) {
  res.json({ categories: await adminCategoryService.listCategories() });
}

// POST /api/admin/categories
async function createCategory(req, res) {
  res.status(201).json({ category: await adminCategoryService.createCategory(req.validated.body.name) });
}

// PUT /api/admin/categories/:id
async function renameCategory(req, res) {
  res.json({ category: await adminCategoryService.renameCategory(req.validated.params.id, req.validated.body.name) });
}

// DELETE /api/admin/categories/:id
async function deleteCategory(req, res) {
  await adminCategoryService.deleteCategory(req.validated.params.id);
  res.json({ message: "Category deleted." });
}

module.exports = { listJobs, getJob, removeJob, restoreJob, listCategories, createCategory, renameCategory, deleteCategory };