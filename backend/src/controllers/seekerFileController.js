const fileService = require("../services/seekerFileService");

// POST /api/seeker/photo   (multipart form, field "photo")
async function uploadPhoto(req, res) {
  res.json({ profile: await fileService.setPhoto(req.user.id, req.file.buffer) });
}

// DELETE /api/seeker/photo
async function removePhoto(req, res) {
  res.json({ profile: await fileService.removePhoto(req.user.id) });
}

// POST /api/seeker/cv   (multipart form, field "cv")
async function uploadCv(req, res) {
  res.json({ profile: await fileService.setCv(req.user.id, req.file.buffer, req.file.originalname) });
}

// DELETE /api/seeker/cv
async function removeCv(req, res) {
  res.json({ profile: await fileService.removeCv(req.user.id) });
}

module.exports = { uploadPhoto, removePhoto, uploadCv, removeCv };