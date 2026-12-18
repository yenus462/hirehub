const prisma = require("../config/prisma");
const AppError = require("../utils/AppError");
const { verifyToken } = require("../utils/token");
const { publicUserSelect } = require("../utils/publicUser");

// Protects a route. The browser must send:  Authorization: Bearer <token>
// On success, req.user holds the logged-in user (never the password hash or the token version).
async function authenticate(req, res, next) {
  const header = req.headers.authorization || "";
  const [scheme, token] = header.split(" ");

  if (scheme !== "Bearer" || !token) {
    throw new AppError("Please log in first.", 401);
  }

  let payload;
  try {
    payload = verifyToken(token);
  } catch (error) {
    throw new AppError("Your session is invalid or expired. Please log in again.", 401);
  }

  const userId = Number(payload.sub);
  if (!Number.isInteger(userId) || userId < 1) {
    throw new AppError("Your session is invalid. Please log in again.", 401);
  }

  // The database decides who this is, so deleted users, suspensions and role changes count immediately
  const user = await prisma.user.findUnique({ where: { id: userId }, select: { ...publicUserSelect, tokenVersion: true } });
  if (!user) throw new AppError("Your session is invalid. Please log in again.", 401);

  if (user.status === "SUSPENDED") {
    throw new AppError("Your account has been suspended. Please contact support.", 403);
  }

  // A password change raises the version. Tokens from before it (older version) stop working.
  // Tokens issued before versions existed carry no "tv" and count as version 0.
  if ((payload.tv ?? 0) !== user.tokenVersion) {
    throw new AppError("Your session ended because your password was changed. Please log in again.", 401);
  }

  delete user.tokenVersion;
  req.user = user;
  next();
}

module.exports = authenticate;