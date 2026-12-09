const { z } = require("zod");

// bcrypt only uses the first 72 characters of a password
const password = z
  .string()
  .min(8, "Password must be at least 8 characters.")
  .max(72, "Password must be at most 72 characters.");

const name = z.string().trim().min(2, "Name must be at least 2 characters.").max(100, "Name must be at most 100 characters.");

const email = z.string().trim().toLowerCase().email("Please enter a valid email address.").max(254, "Email is too long.");

// ADMIN is not allowed here: admin accounts exist only through the seed script
const registerBody = z.object({
  name,
  email,
  password,
  role: z.enum(["SEEKER", "RECRUITER"], { message: "Role must be SEEKER or RECRUITER." }),
});

const loginBody = z.object({
  email,
  password: z.string().min(1, "Password is required.").max(72, "Password is too long."),
});

// Only the name can be changed here. Email and role are never taken from the request.
const updateMeBody = z.object({ name });

const changePasswordBody = z.object({
  currentPassword: z.string().min(1, "Current password is required.").max(72, "Password is too long."),
  newPassword: password,
});

// Used by the admin to suspend or reactivate an account
const accountStatusBody = z.object({
  status: z.enum(["ACTIVE", "SUSPENDED"], { message: "Status must be ACTIVE or SUSPENDED." }),
});

module.exports = { registerBody, loginBody, updateMeBody, changePasswordBody, accountStatusBody };