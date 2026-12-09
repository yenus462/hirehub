const authService = require("../services/authService");

// POST /api/auth/register
async function register(req, res) {
  const result = await authService.register(req.validated.body);
  res.status(201).json(result);
}

// POST /api/auth/login
async function login(req, res) {
  const result = await authService.login(req.validated.body);
  res.json(result);
}

// GET /api/auth/me  (after authenticate)
async function me(req, res) {
  res.json({ user: req.user });
}

module.exports = { register, login, me };