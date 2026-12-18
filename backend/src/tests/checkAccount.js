
// Checks profile updates, password change and account status. The server must be running (npm start).
// It creates its own test users and deletes them at the end.
// Usage: npm run check:account

const prisma = require("../config/prisma");
const { createRunner, call } = require("./helpers");

async function run() {
  const { check, finish } = createRunner();
  const id = Date.now();
  const suffix = "-" + id + "@example.com";
  const password = "Test1234pass";
  const newPassword = "NewPass5678x";

  try {
    const register = (name, role) =>
      call("POST", "/api/auth/register", {
        name,
        email: name.toLowerCase().replace(/ /g, "") + suffix,
        password,
        role,
      });

    const login = (email, pass) =>
      call("POST", "/api/auth/login", { email, password: pass });

    const seekerReg = await register("Acct Seeker", "SEEKER");
    const recruiterReg = await register("Acct Recruiter", "RECRUITER");

    const seeker = seekerReg.data.token;
    const recruiter = recruiterReg.data.token;
    const seekerId = seekerReg.data.user.id;
    const seekerEmail = seekerReg.data.user.email;

    const adminLogin = process.env.ADMIN_PASSWORD
      ? await login("admin@hirehub.com", process.env.ADMIN_PASSWORD)
      : { data: null };

    const admin = adminLogin.data && adminLogin.data.token;

    check(
      "setup: a seeker, a recruiter and the admin are logged in",
      Boolean(seeker && recruiter && admin)
    );

    const adminId = adminLogin.data.user.id;

    // ---------- Update name ----------

    check(
      "updating the name without a token returns 401",
      (await call("PATCH", "/api/auth/me", { name: "Someone" })).status === 401
    );

    const renamed = await call(
      "PATCH",
      "/api/auth/me",
      {
        name: "  Renamed Seeker  ",
        role: "ADMIN",
        email: "hacker@example.com",
        status: "SUSPENDED",
      },
      seeker
    );

    check("a valid name update returns 200", renamed.status === 200, "got " + renamed.status);
    check("the name is trimmed", renamed.data && renamed.data.user.name === "Renamed Seeker");

    check(
      "role, email and status cannot be changed this way",
      renamed.data.user.role === "SEEKER" &&
        renamed.data.user.email === seekerEmail &&
        renamed.data.user.status === "ACTIVE"
    );

    check(
      "a one-letter name returns 400",
      (await call("PATCH", "/api/auth/me", { name: "A" }, seeker)).status === 400
    );

    check(
      "an object as name returns 400",
      (await call("PATCH", "/api/auth/me", { name: { x: 1 } }, seeker)).status === 400
    );

    check(
      "the new name is visible on /me",
      (await call("GET", "/api/auth/me", undefined, seeker)).data.user.name === "Renamed Seeker"
    );

    // ---------- Change password ----------

    const change = (body, token) =>
      call("POST", "/api/auth/change-password", body, token);

    check(
      "changing the password without a token returns 401",
      (await change({ currentPassword: password, newPassword })).status === 401
    );

    check(
      "a wrong current password returns 400",
      (await change({ currentPassword: "WrongPassword1", newPassword }, seeker)).status === 400
    );

    check(
      "a too-short new password returns 400",
      (await change({ currentPassword: password, newPassword: "short" }, seeker)).status === 400
    );

    check(
      "the same new password returns 400",
      (await change({ currentPassword: password, newPassword: password }, seeker)).status === 400
    );

    check(
      "an object as password returns 400",
      (await change({ currentPassword: password, newPassword: { x: 1 } }, seeker)).status === 400
    );

    const changed = await change(
      { currentPassword: password, newPassword },
      seeker
    );

    check("a valid password change returns 200", changed.status === 200, "got " + changed.status);

    // Password changes invalidate the old token.
    // Use the new token returned by the password-change endpoint.
    const updatedSeeker = changed.data && changed.data.token;

    check("password change returns a fresh session token", Boolean(updatedSeeker));

    check(
      "the old password no longer works (401)",
      (await login(seekerEmail, password)).status === 401
    );

    check(
      "the new password works (200)",
      (await login(seekerEmail, newPassword)).status === 200
    );

    // ---------- Admin: suspend and reactivate ----------

    const setStatus = (userId, status, token) =>
      call("PATCH", "/api/admin/users/" + userId + "/status", { status }, token);

    check(
      "changing a status without a token returns 401",
      (await setStatus(seekerId, "SUSPENDED")).status === 401
    );

    check(
      "a seeker cannot change a status (403)",
      (await setStatus(seekerId, "SUSPENDED", updatedSeeker)).status === 403
    );

    check(
      "a recruiter cannot change a status (403)",
      (await setStatus(seekerId, "SUSPENDED", recruiter)).status === 403
    );

    const suspended = await setStatus(seekerId, "SUSPENDED", admin);

    check(
      "the admin can suspend a seeker (200)",
      suspended.status === 200 && suspended.data.user.status === "SUSPENDED",
      "got " + suspended.status
    );

    check(
      "the suspended user's token stops working (403)",
      (await call("GET", "/api/auth/me", undefined, updatedSeeker)).status === 403
    );

    check(
      "the suspended user cannot log in (403)",
      (await login(seekerEmail, newPassword)).status === 403
    );

    check(
      "a notification was saved for the suspended user",
      (await prisma.notification.count({
        where: { userId: seekerId, type: "ACCOUNT" },
      })) === 1
    );

    const again = await setStatus(seekerId, "SUSPENDED", admin);

    check(
      "suspending twice is harmless and creates no second notification",
      again.status === 200 &&
        (await prisma.notification.count({ where: { userId: seekerId } })) === 1
    );

    const reactivated = await setStatus(seekerId, "ACTIVE", admin);

    check(
      "the admin can reactivate the account (200)",
      reactivated.status === 200 && reactivated.data.user.status === "ACTIVE"
    );

    check(
      "the user can log in again (200)",
      (await login(seekerEmail, newPassword)).status === 200
    );

    check(
      "a second notification was saved",
      (await prisma.notification.count({ where: { userId: seekerId } })) === 2
    );

    // ---------- Admin protections ----------

    check(
      "the admin cannot suspend themselves (400)",
      (await setStatus(adminId, "SUSPENDED", admin)).status === 400
    );

    const otherAdmin = await prisma.user.create({
      data: {
        name: "Other Admin",
        email: "other-admin" + suffix,
        passwordHash: "x",
        role: "ADMIN",
      },
    });

    check(
      "an administrator account cannot be suspended (403)",
      (await setStatus(otherAdmin.id, "SUSPENDED", admin)).status === 403
    );

    check(
      "an unknown user returns 404",
      (await setStatus(99999999, "SUSPENDED", admin)).status === 404
    );

    check(
      "a bad user id returns 400",
      (await setStatus("abc", "SUSPENDED", admin)).status === 400
    );

    check(
      "a bad status returns 400",
      (await setStatus(seekerId, "DELETED", admin)).status === 400
    );

    check(
      "an object as status returns 400",
      (
        await call(
          "PATCH",
          "/api/admin/users/" + seekerId + "/status",
          { status: { x: 1 } },
          admin
        )
      ).status === 400
    );
  } finally {
    await prisma.user.deleteMany({
      where: { email: { endsWith: suffix } },
    });
  }

  return finish();
}

run()
  .catch((error) => {
    console.error(
      "Could not run the checks. Is the server running (npm start)? ",
      error.message
    );
    return 1;
  })
  .then(async (code) => {
    await prisma.$disconnect();
    process.exit(code);
  });
