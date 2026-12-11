const express = require("express");
const { listCompanies, getCompany } = require("../controllers/companyController");
const validate = require("../middleware/validate");
const { slugParams, companyListQuery } = require("../validators/company");

const router = express.Router();

router.get("/", validate({ query: companyListQuery }), listCompanies);
router.get("/:slug", validate({ params: slugParams }), getCompany);

module.exports = router;