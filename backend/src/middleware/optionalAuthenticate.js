const prisma = require("../config/prisma");
const { verifyToken } = require("../utils/token");
const { publicUserSelect } = require("../utils/publicUser");

// For public pages that look slightly different for a logged-in person (for example a "saved" heart).
// It NEVER blocks the request: no token, a bad token, an expired token, a deleted or a suspended
// account, and a token from before a password change all simply mean "visitor".
// When the person is valid, req.user is set like in authenticate.
async function optionalAuthenticate(req, res, next) {
  const header = req.headers.authorization || "";
  const [scheme, token] = header.split(" ");
  if (scheme !== "Bearer" || !token) return next();

  let payload;
  try {
    payload = verifyToken(token);
  } catch {
    return next();
  }

  const userId = Number(payload.sub);
  if (!Number.isInteger(userId) || userId < 1) return next();

  const user = await prisma.user.findUnique({ where: { id: userId }, select: { ...publicUserSelect, tokenVersion: true } });
  if (user && user.status === "ACTIVE" && (payload.tv ?? 0) === user.tokenVersion) {
    delete user.tokenVersion;
    req.user = user;
  }

  next();
}

module.exports = optionalAuthenticate;