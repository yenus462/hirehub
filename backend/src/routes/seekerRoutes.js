const express = require("express");
const seeker = require("../controllers/seekerController");
const files = require("../controllers/seekerFileController");
const authenticate = require("../middleware/authenticate");
const requireRole = require("../middleware/requireRole");
const validate = require("../middleware/validate");
const { uploadSingle } = require("../middleware/upload");
const { uploadLimiter } = require("../middleware/rateLimiters");
const { idParams } = require("../validators/common");
const { profileBody, educationBody, experienceBody, skillsBody } = require("../validators/seeker");

const router = express.Router();

// One guard protects every route in this file. There is no id for the profile itself,
// so a seeker can only ever reach their own data.
router.use(authenticate, requireRole("SEEKER"));

router.get("/profile", seeker.getProfile);
router.put("/profile", validate({ body: profileBody }), seeker.updateProfile);

router.post("/education", validate({ body: educationBody }), seeker.addEducation);
router.put("/education/:id", validate({ params: idParams, body: educationBody }), seeker.updateEducation);
router.delete("/education/:id", validate({ params: idParams }), seeker.deleteEducation);

router.post("/experience", validate({ body: experienceBody }), seeker.addExperience);
router.put("/experience/:id", validate({ params: idParams, body: experienceBody }), seeker.updateExperience);
router.delete("/experience/:id", validate({ params: idParams }), seeker.deleteExperience);

router.put("/skills", validate({ body: skillsBody }), seeker.setSkills);

// Files. The login check above runs first, so strangers can never upload anything.
router.post("/photo", uploadLimiter, uploadSingle("photo", "image"), files.uploadPhoto);
router.delete("/photo", files.removePhoto);
router.post("/cv", uploadLimiter, uploadSingle("cv", "document"), files.uploadCv);
router.delete("/cv", files.removeCv);

module.exports = router;