const express = require("express");
const { setUserStatus } = require("../controllers/accountController");
const admin = require("../controllers/adminController");
const content = require("../controllers/adminContentController");
const stats = require("../controllers/adminStatsController");
const authenticate = require("../middleware/authenticate");
const requireRole = require("../middleware/requireRole");
const validate = require("../middleware/validate");
const { idParams } = require("../validators/common");
const { accountStatusBody } = require("../validators/auth");
const { adminUsersQuery, adminCompaniesQuery } = require("../validators/admin");
const { adminJobsQuery, removeJobBody, categoryBody } = require("../validators/adminContent");
const { analyticsQuery } = require("../validators/analytics");

const router = express.Router();

// One guard protects every route in this file, so no admin route can be forgotten
router.use(authenticate, requireRole("ADMIN"));

// ---------- Users ----------
router.get("/users", validate({ query: adminUsersQuery }), admin.listUsers);
router.get("/users/:id", validate({ params: idParams }), admin.getUser);
router.patch("/users/:id/status", validate({ params: idParams, body: accountStatusBody }), setUserStatus);

// ---------- Companies ----------
router.get("/companies", validate({ query: adminCompaniesQuery }), admin.listCompanies);
router.get("/companies/:id", validate({ params: idParams }), admin.getCompany);
router.delete("/companies/:id/logo", validate({ params: idParams }), admin.removeCompanyLogo);

// ---------- Job moderation ----------
router.get("/jobs", validate({ query: adminJobsQuery }), content.listJobs);
router.get("/jobs/:id", validate({ params: idParams }), content.getJob);
router.post("/jobs/:id/remove", validate({ params: idParams, body: removeJobBody }), content.removeJob);
router.post("/jobs/:id/restore", validate({ params: idParams }), content.restoreJob);

// ---------- Categories ----------
router.get("/categories", content.listCategories);
router.post("/categories", validate({ body: categoryBody }), content.createCategory);
router.put("/categories/:id", validate({ params: idParams, body: categoryBody }), content.renameCategory);
router.delete("/categories/:id", validate({ params: idParams }), content.deleteCategory);

// ---------- Platform statistics ----------
router.get("/stats", validate({ query: analyticsQuery }), stats.getStats);

module.exports = router;