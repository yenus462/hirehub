const express = require("express");
const recruiter = require("../controllers/recruiterController");
const authenticate = require("../middleware/authenticate");
const requireRole = require("../middleware/requireRole");
const validate = require("../middleware/validate");
const { uploadSingle } = require("../middleware/upload");
const { companyBody, recruiterProfileBody } = require("../validators/company");

const router = express.Router();

// One guard protects every route in this file
router.use(authenticate, requireRole("RECRUITER"));

router.get("/profile", recruiter.getProfile);
router.put("/profile", validate({ body: recruiterProfileBody }), recruiter.updateProfile);

// "My company": there is no id in these addresses, so nobody can point at someone else's company
router.post("/company", validate({ body: companyBody }), recruiter.createCompany);
router.put("/company", validate({ body: companyBody }), recruiter.updateCompany);
router.post("/company/logo", uploadSingle("logo", "image"), recruiter.uploadLogo);
router.delete("/company/logo", recruiter.removeLogo);

module.exports = router;