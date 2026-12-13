const profileService = require("../services/seekerProfileService");

// GET /api/seeker/profile
async function getProfile(req, res) {
  res.json({ profile: await profileService.getProfile(req.user.id) });
}

// PUT /api/seeker/profile
async function updateProfile(req, res) {
  res.json({ profile: await profileService.updateProfile(req.user.id, req.validated.body) });
}

// POST /api/seeker/education
async function addEducation(req, res) {
  res.status(201).json({ education: await profileService.addEducation(req.user.id, req.validated.body) });
}

// PUT /api/seeker/education/:id
async function updateEducation(req, res) {
  res.json({ education: await profileService.updateEducation(req.user.id, req.validated.params.id, req.validated.body) });
}

// DELETE /api/seeker/education/:id
async function deleteEducation(req, res) {
  await profileService.deleteEducation(req.user.id, req.validated.params.id);
  res.json({ message: "Education entry deleted." });
}

// POST /api/seeker/experience
async function addExperience(req, res) {
  res.status(201).json({ experience: await profileService.addExperience(req.user.id, req.validated.body) });
}

// PUT /api/seeker/experience/:id
async function updateExperience(req, res) {
  res.json({ experience: await profileService.updateExperience(req.user.id, req.validated.params.id, req.validated.body) });
}

// DELETE /api/seeker/experience/:id
async function deleteExperience(req, res) {
  await profileService.deleteExperience(req.user.id, req.validated.params.id);
  res.json({ message: "Work experience entry deleted." });
}

// PUT /api/seeker/skills
async function setSkills(req, res) {
  res.json({ skills: await profileService.setSkills(req.user.id, req.validated.body.skills) });
}

module.exports = {
  getProfile,
  updateProfile,
  addEducation,
  updateEducation,
  deleteEducation,
  addExperience,
  updateExperience,
  deleteExperience,
  setSkills,
};