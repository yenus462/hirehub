const express = require("express");
const authenticate = require("../middleware/authenticate");
const requireRole = require("../middleware/requireRole");

// Used only to prove the guards work. app.js does NOT mount these in production.
const router = express.Router();

const reply = (req, res) => res.json({ ok: true, role: req.user.role });

router.get("/seeker", authenticate, requireRole("SEEKER"), reply);
router.get("/recruiter", authenticate, requireRole("RECRUITER"), reply);
router.get("/admin", authenticate, requireRole("ADMIN"), reply);

module.exports = router;