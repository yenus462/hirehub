const express = require("express");
const { setUserStatus } = require("../controllers/accountController");
const admin = require("../controllers/adminController");
const authenticate = require("../middleware/authenticate");
const requireRole = require("../middleware/requireRole");
const validate = require("../middleware/validate");
const { idParams } = require("../validators/common");
const { accountStatusBody } = require("../validators/auth");
const { adminUsersQuery, adminCompaniesQuery } = require("../validators/admin");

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

module.exports = router;