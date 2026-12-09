// Checks authentication and role guards. The server must be running (npm start).
// It creates its own test users and deletes them at the end.
// Usage:  npm run check:access

const jwt = require("jsonwebtoken");
const env = require("../config/env");
const prisma = require("../config/prisma");
const { createRunner, call } = require("./helpers");

async function run() {
  const { check, finish } = createRunner();
  const id = Date.now();
  const suffix = "-" + id + "@example.com";
  const password = "Test1234pass";

  try {
    const register = (name, role) =>
      call("POST", "/api/auth/register", { name, email: name.toLowerCase().replace(/ /g, "") + suffix, password, role });

    const seekerReg = await register("Access Seeker", "SEEKER");
    const recruiterReg = await register("Access Recruiter", "RECRUITER");
    const ghostReg = await register("Access Ghost", "SEEKER");
    const seeker = seekerReg.data.token;
    const recruiter = recruiterReg.data.token;
    const seekerId = seekerReg.data.user.id;

    const adminLogin = process.env.ADMIN_PASSWORD
      ? await call("POST", "/api/auth/login", { email: "admin@hirehub.com", password: process.env.ADMIN_PASSWORD })
      : { data: null };
    const admin = adminLogin.data && adminLogin.data.token;
    check("setup: a seeker, a recruiter and the admin are logged in", Boolean(seeker && recruiter && admin));

    // ---------- /me ----------
    check("/me without a token returns 401", (await call("GET", "/api/auth/me")).status === 401);
    check("/me with a fake token returns 401", (await call("GET", "/api/auth/me", undefined, "not.a.real.token")).status === 401);
    const me = await call("GET", "/api/auth/me", undefined, seeker);
    check("/me with a valid token returns the user", me.status === 200 && me.data.user.id === seekerId && me.data.user.role === "SEEKER");
    check("/me has no password data", !me.text.toLowerCase().includes("passwordhash"));
    check("errors use the standard shape", (await call("GET", "/api/auth/me")).data.error.message === "Please log in first.");

    // ---------- Role guards ----------
    const matrix = [
      ["/api/_check/seeker", null, 401],
      ["/api/_check/seeker", seeker, 200],
      ["/api/_check/seeker", recruiter, 403],
      ["/api/_check/seeker", admin, 403],
      ["/api/_check/recruiter", null, 401],
      ["/api/_check/recruiter", seeker, 403],
      ["/api/_check/recruiter", recruiter, 200],
      ["/api/_check/recruiter", admin, 403],
      ["/api/_check/admin", null, 401],
      ["/api/_check/admin", seeker, 403],
      ["/api/_check/admin", recruiter, 403],
      ["/api/_check/admin", admin, 200],
    ];
    const names = new Map([[seeker, "seeker"], [recruiter, "recruiter"], [admin, "admin"], [null, "no login"]]);
    for (const [path, token, expected] of matrix) {
      const r = await call("GET", path, undefined, token || undefined);
      check(path.replace("/api/_check/", "") + " route as " + names.get(token) + " returns " + expected, r.status === expected, "got " + r.status);
    }

    // ---------- Token attacks ----------
    const probe = (token) => call("GET", "/api/_check/admin", undefined, token);

    const forged = jwt.sign({ role: "ADMIN" }, "a-completely-wrong-secret-that-is-long-enough", { subject: String(seekerId), algorithm: "HS256" });
    check("a token signed with a wrong secret is rejected (401)", (await probe(forged)).status === 401);

    const expired = jwt.sign({ role: "ADMIN" }, env.jwtSecret, { subject: String(seekerId), expiresIn: -60, algorithm: "HS256" });
    check("an expired token is rejected (401)", (await probe(expired)).status === 401);

    const noneToken =
      Buffer.from(JSON.stringify({ alg: "none", typ: "JWT" })).toString("base64url") + "." +
      Buffer.from(JSON.stringify({ sub: String(seekerId), role: "ADMIN" })).toString("base64url") + ".";
    check('a token with algorithm "none" is rejected (401)', (await probe(noneToken)).status === 401);

    const hs512 = jwt.sign({ role: "ADMIN" }, env.jwtSecret, { subject: String(seekerId), algorithm: "HS512" });
    check("a token with a different algorithm is rejected (401)", (await probe(hs512)).status === 401);

    const badSub = jwt.sign({ role: "ADMIN" }, env.jwtSecret, { subject: "abc", algorithm: "HS256" });
    check("a signed token with a non-numeric subject is rejected (401)", (await probe(badSub)).status === 401);

    const ghostSub = jwt.sign({ role: "ADMIN" }, env.jwtSecret, { subject: "999999999", algorithm: "HS256" });
    check("a signed token for a user that does not exist is rejected (401)", (await probe(ghostSub)).status === 401);

    const claimsAdmin = jwt.sign({ role: "ADMIN" }, env.jwtSecret, { subject: String(seekerId), algorithm: "HS256" });
    check("a seeker token that CLAIMS the ADMIN role is still blocked (403)", (await probe(claimsAdmin)).status === 403);

    const basic = await call("GET", "/api/auth/me", undefined, undefined, { Authorization: "Basic abc" });
    check("a non-Bearer authorization header is rejected (401)", basic.status === 401);
    const emptyBearer = await call("GET", "/api/auth/me", undefined, undefined, { Authorization: "Bearer " });
    check("an empty Bearer token is rejected (401)", emptyBearer.status === 401);

    // ---------- The database decides: suspension and deletion work immediately ----------
    await prisma.user.update({ where: { id: seekerId }, data: { status: "SUSPENDED" } });
    const whileSuspended = await call("GET", "/api/auth/me", undefined, seeker);
    check("a suspended user's existing token stops working (403)", whileSuspended.status === 403, "got " + whileSuspended.status);
    await prisma.user.update({ where: { id: seekerId }, data: { status: "ACTIVE" } });
    check("after reactivation the same token works again (200)", (await call("GET", "/api/auth/me", undefined, seeker)).status === 200);

    await prisma.user.delete({ where: { id: ghostReg.data.user.id } });
    check("the token of a deleted user stops working (401)", (await call("GET", "/api/auth/me", undefined, ghostReg.data.token)).status === 401);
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