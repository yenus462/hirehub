const bcrypt = require("bcrypt");
const prisma = require("../config/prisma");
const AppError = require("../utils/AppError");
const { publicUserSelect } = require("../utils/publicUser");
const { signToken } = require("../utils/token");

const SALT_ROUNDS = 10;

async function updateName(userId, name) {
  return prisma.user.update({ where: { id: userId }, data: { name }, select: publicUserSelect });
}

// Changes the password and ends every older session. Returns a fresh token for the person who changed it.
async function changePassword(userId, currentPassword, newPassword) {
  const user = await prisma.user.findUnique({ where: { id: userId }, select: { passwordHash: true } });

  if (!(await bcrypt.compare(currentPassword, user.passwordHash))) {
    throw new AppError("Your current password is incorrect.", 400);
  }
  if (currentPassword === newPassword) {
    throw new AppError("The new password must be different from the current one.", 400);
  }

  const updated = await prisma.user.update({
    where: { id: userId },
    data: { passwordHash: await bcrypt.hash(newPassword, SALT_ROUNDS), tokenVersion: { increment: 1 } },
    select: { id: true, role: true, tokenVersion: true },
  });

  return signToken(updated);
}

// Admin: suspend or reactivate another person's account
async function setUserStatus(adminId, targetId, status) {
  if (targetId === adminId) {
    throw new AppError("You cannot change the status of your own account.", 400);
  }

  const target = await prisma.user.findUnique({ where: { id: targetId }, select: { id: true, role: true, status: true } });
  if (!target) throw new AppError("User not found.", 404);

  if (target.role === "ADMIN") {
    throw new AppError("Administrator accounts cannot be suspended.", 403);
  }

  if (target.status === status) {
    return prisma.user.findUnique({ where: { id: targetId }, select: publicUserSelect });
  }

  const [user] = await prisma.$transaction([
    prisma.user.update({ where: { id: targetId }, data: { status }, select: publicUserSelect }),
    prisma.notification.create({
      data: {
        userId: targetId,
        type: "ACCOUNT",
        title: status === "SUSPENDED" ? "Account suspended" : "Account reactivated",
        message:
          status === "SUSPENDED"
            ? "Your account was suspended by an administrator."
            : "Your account was reactivated. Welcome back.",
      },
    }),
  ]);

  return user;
}

module.exports = { updateName, changePassword, setUserStatus };