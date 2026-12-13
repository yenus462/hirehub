const prisma = require("../config/prisma");
const AppError = require("../utils/AppError");
const { toSkipTake, buildPagination } = require("../utils/pagination");

// What a notification looks like when sent to the browser. The owner (userId) is never included.
const notificationSelect = {
  id: true,
  type: true,
  title: true,
  message: true,
  link: true,
  read: true,
  createdAt: true,
};

function countUnread(userId) {
  return prisma.notification.count({ where: { userId, read: false } });
}

async function list(userId, { unread, page, pageSize }) {
  const where = { userId };
  if (unread) where.read = false;

  const [total, rows] = await prisma.$transaction([
    prisma.notification.count({ where }),
    prisma.notification.findMany({
      where,
      orderBy: [{ createdAt: "desc" }, { id: "desc" }],
      ...toSkipTake(page, pageSize),
      select: notificationSelect,
    }),
  ]);

  return { notifications: rows, unreadCount: await countUnread(userId), pagination: buildPagination(page, pageSize, total) };
}

async function getUnreadCount(userId) {
  return { unreadCount: await countUnread(userId) };
}

// Marking a notification that is already read is harmless
async function markRead(userId, id) {
  // The owner is part of the query, so someone else's notification is simply "not found"
  const result = await prisma.notification.updateMany({ where: { id, userId }, data: { read: true } });
  if (result.count !== 1) throw new AppError("Notification not found.", 404);

  const notification = await prisma.notification.findFirst({ where: { id, userId }, select: notificationSelect });
  return { notification, unreadCount: await countUnread(userId) };
}

async function markAllRead(userId) {
  const result = await prisma.notification.updateMany({ where: { userId, read: false }, data: { read: true } });
  return { updated: result.count, unreadCount: await countUnread(userId) };
}

async function remove(userId, id) {
  const result = await prisma.notification.deleteMany({ where: { id, userId } });
  if (result.count !== 1) throw new AppError("Notification not found.", 404);
  return { unreadCount: await countUnread(userId) };
}

module.exports = { list, getUnreadCount, markRead, markAllRead, remove };