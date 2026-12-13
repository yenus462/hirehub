const express = require("express");
const recruiter = require("../controllers/recruiterController");
const jobs = require("../controllers/jobController");
const applicants = require("../controllers/applicantController");
const analytics = require("../controllers/recruiterAnalyticsController");
const authenticate = require("../middleware/authenticate");
const requireRole = require("../middleware/requireRole");
const validate = require("../middleware/validate");
const { uploadSingle } = require("../middleware/upload");
const { idParams } = require("../validators/common");
const { companyBody, recruiterProfileBody } = require("../validators/company");
const { jobBody, jobStatusBody, myJobsQuery } = require("../validators/job");
const { applicantsQuery, applicantStatusBody, applicantNoteBody } = require("../validators/applicant");
const { analyticsQuery } = require("../validators/analytics");

const router = express.Router();

// One guard protects every route in this file
router.use(authenticate, requireRole("RECRUITER"));

// ---------- Profile and company ----------
router.get("/profile", recruiter.getProfile);
router.put("/profile", validate({ body: recruiterProfileBody }), recruiter.updateProfile);

// "My company": there is no id in these addresses, so nobody can point at someone else's company
router.post("/company", validate({ body: companyBody }), recruiter.createCompany);
router.put("/company", validate({ body: companyBody }), recruiter.updateCompany);
router.post("/company/logo", uploadSingle("logo", "image"), recruiter.uploadLogo);
router.delete("/company/logo", recruiter.removeLogo);

// ---------- Jobs of my company ----------
router.get("/jobs", validate({ query: myJobsQuery }), jobs.listMyJobs);
router.post("/jobs", validate({ body: jobBody }), jobs.createJob);
router.get("/jobs/:id", validate({ params: idParams }), jobs.getMyJob);
router.put("/jobs/:id", validate({ params: idParams, body: jobBody }), jobs.updateJob);
router.patch("/jobs/:id/status", validate({ params: idParams, body: jobStatusBody }), jobs.changeStatus);
router.delete("/jobs/:id", validate({ params: idParams }), jobs.deleteJob);

// ---------- Applicants and the hiring pipeline ----------
router.get("/jobs/:id/applicants", validate({ params: idParams, query: applicantsQuery }), applicants.listApplicants);
router.get("/applications/:id", validate({ params: idParams }), applicants.getApplicant);
router.patch("/applications/:id/status", validate({ params: idParams, body: applicantStatusBody }), applicants.updateStatus);
router.put("/applications/:id/note", validate({ params: idParams, body: applicantNoteBody }), applicants.setNote);

// ---------- Numbers for the dashboard ----------
router.get("/analytics", validate({ query: analyticsQuery }), analytics.getOverview);

module.exports = router;