const express = require("express");
const authenticate = require("../middleware/authenticate");
const { uploadSingle } = require("../middleware/upload");
const storage = require("../services/storageService");

// Used only to prove the upload pipeline works. app.js does NOT mount these in production.
const router = express.Router();

router.post("/image", authenticate, uploadSingle("file", "image"), async (req, res) => {
  const file = await storage.uploadImage(req.file.buffer, "checks");
  res.status(201).json({ file });
});

router.post("/document", authenticate, uploadSingle("file", "document"), async (req, res) => {
  const file = await storage.uploadDocument(req.file.buffer, "checks");
  res.status(201).json({ file });
});

module.exports = router;