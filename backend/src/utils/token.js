const jwt = require("jsonwebtoken");
const env = require("../config/env");

// Creates a signed token. The user id is stored as "sub" (the subject).
// The role is included for convenience but is NEVER trusted: the server reads the role from the database.
// "tv" is the user's token version. A password change raises it, which ends every older token.
function signToken(user) {
  return jwt.sign({ role: user.role, tv: user.tokenVersion ?? 0 }, env.jwtSecret, {
    subject: String(user.id),
    expiresIn: env.jwtExpiresIn,
    algorithm: "HS256",
  });
}

// Checks the signature and expiry. Only HS256 is accepted. Throws if the token is not valid.
function verifyToken(token) {
  return jwt.verify(token, env.jwtSecret, { algorithms: ["HS256"] });
}

module.exports = { signToken, verifyToken };