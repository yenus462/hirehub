const accountService = require("../services/accountService");

// PATCH /api/auth/me
async function updateMe(req, res) {
  const user = await accountService.updateName(req.user.id, req.validated.body.name);
  res.json({ user });
}

// POST /api/auth/change-password
// Every older session ends. The answer carries a new token so this session continues.
async function changePassword(req, res) {
  const { currentPassword, newPassword } = req.validated.body;
  const token = await accountService.changePassword(req.user.id, currentPassword, newPassword);
  res.json({ message: "Your password was changed.", token });
}

// PATCH /api/admin/users/:id/status
async function setUserStatus(req, res) {
  const user = await accountService.setUserStatus(req.user.id, req.validated.params.id, req.validated.body.status);
  res.json({ user });
}

module.exports = { updateMe, changePassword, setUserStatus };