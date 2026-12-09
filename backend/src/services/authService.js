const bcrypt = require("bcrypt");
const prisma = require("../config/prisma");
const AppError = require("../utils/AppError");
const { signToken } = require("../utils/token");
const { publicUserSelect, toPublicUser } = require("../utils/publicUser");

const SALT_ROUNDS = 10;

// Compared against when the email is unknown, so response time does not reveal which emails exist
const DUMMY_HASH = bcrypt.hashSync("dummy-password-for-timing", SALT_ROUNDS);

// Creates the account and its empty profile together
async function register({ name, email, password, role }) {
  const existing = await prisma.user.findUnique({ where: { email }, select: { id: true } });
  if (existing) throw new AppError("An account with this email already exists.", 409);

  const passwordHash = await bcrypt.hash(password, SALT_ROUNDS);

  try {
    const user = await prisma.user.create({
      data: {
        name,
        email,
        passwordHash,
        role,
        ...(role === "SEEKER" ? { seekerProfile: { create: {} } } : { recruiterProfile: { create: {} } }),
      },
      select: publicUserSelect,
    });

    return { user, token: signToken(user) };
  } catch (error) {
    // Two registrations with the same email at the same instant: the database unique rule decides
    if (error.code === "P2002") throw new AppError("An account with this email already exists.", 409);
    throw error;
  }
}

async function login({ email, password }) {
  const user = await prisma.user.findUnique({ where: { email } });

  // Always run bcrypt, even for unknown emails
  const passwordOk = await bcrypt.compare(password, user ? user.passwordHash : DUMMY_HASH);
  if (!user || !passwordOk) throw new AppError("Invalid email or password.", 401);

  if (user.status === "SUSPENDED") {
    throw new AppError("Your account has been suspended. Please contact support.", 403);
  }

  return { user: toPublicUser(user), token: signToken(user) };
}

module.exports = { register, login };