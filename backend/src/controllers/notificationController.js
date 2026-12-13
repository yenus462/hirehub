const notificationService = require("../services/notificationService");

// GET /api/notifications
async function list(req, res) {
  res.json(await notificationService.list(req.user.id, req.validated.query));
}

// GET /api/notifications/unread-count
async function unreadCount(req, res) {
  res.json(await notificationService.getUnreadCount(req.user.id));
}

// PATCH /api/notifications/:id/read
async function markRead(req, res) {
  res.json(await notificationService.markRead(req.user.id, req.validated.params.id));
}

// POST /api/notifications/read-all
async function markAllRead(req, res) {
  res.json(await notificationService.markAllRead(req.user.id));
}

// DELETE /api/notifications/:id
async function remove(req, res) {
  res.json(await notificationService.remove(req.user.id, req.validated.params.id));
}

module.exports = { list, unreadCount, markRead, markAllRead, remove };