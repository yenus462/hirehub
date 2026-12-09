// Checks registration and login. The server must be running (npm start).
// It creates its own test users and deletes them at the end.
// Usage:  npm run check:auth

const prisma = require("../config/prisma");
const { createRunner, call } = require("./helpers");

async function run() {
  const { check, finish } = createRunner();
  const id = Date.now();
  const suffix = "-" + id + "@example.com";
  const password = "Test1234pass";

  const seekerEmail = "auth-seeker" + suffix;
  const recruiterEmail = "auth-recruiter" + suffix;
  const register = (body) => call("POST", "/api/auth/register", body);
  const login = (email, pass) => call("POST", "/api/auth/login", { email, password: pass });

  try {
    // ---------- Registration ----------
    const seeker = await register({ name: "Test Seeker", email: seekerEmail, password, role: "SEEKER" });
    check("registering a seeker returns 201", seeker.status === 201, "got " + seeker.status);
    check("the new user is an ACTIVE SEEKER", seeker.data && seeker.data.user.role === "SEEKER" && seeker.data.user.status === "ACTIVE");
    check("a token is returned", seeker.data && typeof seeker.data.token === "string" && seeker.data.token.split(".").length === 3);
    check("the response has no password data", !JSON.stringify(seeker.data).toLowerCase().includes("passwordhash") && !JSON.stringify(seeker.data).toLowerCase().includes('"password"'));

    const seekerRow = await prisma.user.findUnique({ where: { email: seekerEmail }, include: { seekerProfile: true } });
    check("an empty seeker profile was created", seekerRow && seekerRow.seekerProfile !== null);
    check("the password is stored as a bcrypt hash", seekerRow && seekerRow.passwordHash.startsWith("$2") && seekerRow.passwordHash !== password);

    const recruiter = await register({ name: "Test Recruiter", email: recruiterEmail, password, role: "RECRUITER" });
    check("registering a recruiter returns 201", recruiter.status === 201 && recruiter.data.user.role === "RECRUITER");
    const recruiterRow = await prisma.user.findUnique({ where: { email: recruiterEmail }, include: { recruiterProfile: true } });
    check("an empty recruiter profile was created", recruiterRow && recruiterRow.recruiterProfile !== null);

    const sneaky = await register({ name: "Sneaky", email: "auth-sneaky" + suffix, password, role: "SEEKER", id: 1, status: "SUSPENDED" });
    check("extra fields such as id and status are ignored", sneaky.status === 201 && sneaky.data.user.id !== 1 && sneaky.data.user.status === "ACTIVE");

    // ---------- Registration refusals ----------
    check("registering as ADMIN is refused (400)", (await register({ name: "Admin Try", email: "auth-admin" + suffix, password, role: "ADMIN" })).status === 400);
    check("a missing role is refused (400)", (await register({ name: "No Role", email: "auth-norole" + suffix, password })).status === 400);
    check("an object as role is refused (400)", (await register({ name: "Obj Role", email: "auth-obj" + suffix, password, role: { x: 1 } })).status === 400);
    check("a duplicate email returns 409", (await register({ name: "Copy", email: seekerEmail, password, role: "SEEKER" })).status === 409);
    check("a duplicate email in capital letters returns 409", (await register({ name: "Copy", email: seekerEmail.toUpperCase(), password, role: "SEEKER" })).status === 409);

    const shortPass = await register({ name: "Short", email: "auth-short" + suffix, password: "abc123", role: "SEEKER" });
    check("a short password returns 400 with field details", shortPass.status === 400 && Array.isArray(shortPass.data.error.details) && shortPass.data.error.details[0].field === "password");
    check("a 73-character password returns 400", (await register({ name: "Long", email: "auth-long" + suffix, password: "x".repeat(73), role: "SEEKER" })).status === 400);
    check("an invalid email returns 400", (await register({ name: "Bad Mail", email: "not-an-email", password, role: "SEEKER" })).status === 400);
    check("an object as email returns 400", (await register({ name: "Obj Mail", email: { contains: "" }, password, role: "SEEKER" })).status === 400);
    check("a one-letter name returns 400", (await register({ name: "A", email: "auth-name" + suffix, password, role: "SEEKER" })).status === 400);

    // Two registrations with the same new email at the same moment: only one can win
    const raceEmail = "auth-race" + suffix;
    const race = await Promise.all(Array.from({ length: 4 }, () => register({ name: "Race", email: raceEmail, password, role: "SEEKER" })));
    check("4 simultaneous registrations of one email: exactly 1 succeeds", race.filter((r) => r.status === 201).length === 1, race.map((r) => r.status).join(","));

    // ---------- Login ----------
    const ok = await login(seekerEmail, password);
    check("login returns 200 and a token", ok.status === 200 && typeof ok.data.token === "string");
    check("login response has no password data", !JSON.stringify(ok.data).toLowerCase().includes("passwordhash"));
    check("login works with the email in capital letters", (await login(seekerEmail.toUpperCase(), password)).status === 200);

    const wrong = await login(seekerEmail, "WrongPassword1");
    const unknown = await login("nobody" + suffix, password);
    check("a wrong password returns 401", wrong.status === 401);
    check("an unknown email returns 401", unknown.status === 401);
    check("both failures use the same message", wrong.data.error.message === unknown.data.error.message);
    check("an empty body returns 400", (await call("POST", "/api/auth/login", {})).status === 400);
    check("an object as email is refused", [400, 401].includes((await call("POST", "/api/auth/login", { email: { contains: "" }, password })).status));
    check("SQL-style input does not log anyone in", [400, 401].includes((await login("' OR '1'='1", "' OR '1'='1")).status));

    // ---------- Suspended accounts ----------
    await prisma.user.update({ where: { email: seekerEmail }, data: { status: "SUSPENDED" } });
    const suspended = await login(seekerEmail, password);
    check("a suspended account cannot log in (403)", suspended.status === 403, "got " + suspended.status);
    const suspendedWrong = await login(seekerEmail, "WrongPassword1");
    check("a wrong password for a suspended account still gives 401", suspendedWrong.status === 401);
    await prisma.user.update({ where: { email: seekerEmail }, data: { status: "ACTIVE" } });

    // ---------- Seeded accounts ----------
    check("the seeded seeker can log in", (await login("seeker@example.com", "Seeker1234")).status === 200);
    check("the seeded recruiter can log in", (await login("recruiter@example.com", "Recruiter1234")).status === 200);
    if (process.env.ADMIN_PASSWORD) {
      const admin = await login("admin@hirehub.com", process.env.ADMIN_PASSWORD);
      check("the seeded admin can log in with role ADMIN", admin.status === 200 && admin.data.user.role === "ADMIN");
    }
  } finally {
    await prisma.user.deleteMany({ where: { email: { endsWith: suffix } } });
  }

  return finish();
}

run()
  .catch((error) => {
    console.error("Could not run the checks. Is the server running (npm start)? ", error.message);
    return 1;
  })
  .then(async (code) => {
    await prisma.$disconnect();
    process.exit(code);
  });