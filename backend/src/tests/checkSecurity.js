// Checks the token version, the search indexes and a few general protections.
// The server must be running (npm start). It creates its own user and deletes it.
// Usage:  npm run check:security

const jwt = require("jsonwebtoken");
const env = require("../config/env");
const prisma = require("../config/prisma");
const { createRunner, call, ROOT } = require("./helpers");

async function run() {
  const { check, finish } = createRunner();
  const id = Date.now();
  const suffix = "-" + id + "@example.com";
  const password = "Test1234pass";
  const newPassword = "NewPass5678x";
  const third = "Third9012pass";

  try {
    const reg = await call("POST", "/api/auth/register", { name: "Sec User", email: "secuser" + suffix, password, role: "SEEKER" });
    const T1 = reg.data.token;
    const userId = reg.data.user.id;
    const me = (token) => call("GET", "/api/auth/me", undefined, token);
    const sign = (claims) => jwt.sign({ role: "SEEKER", ...claims }, env.jwtSecret, { subject: String(userId), algorithm: "HS256" });

    // ---------- Token version ----------
    check("a new token works", (await me(T1)).status === 200);
    check("a token from before versions existed (no tv) still works", (await me(sign({}))).status === 200);
    check("a token claiming a higher version is refused (401)", (await me(sign({ tv: 5 }))).status === 401);
    check("a token with the version as text is refused (401)", (await me(sign({ tv: "0" }))).status === 401);

    const jobList = await call("GET", "/api/jobs?pageSize=1");
    const jobId = jobList.data.jobs[0].id;
    check("setup: the seeker saved a job", (await call("PUT", "/api/saved-jobs/" + jobId, undefined, T1)).status === 200);
    check("with the valid token the job shows as saved", (await call("GET", "/api/jobs/" + jobId, undefined, T1)).data.job.saved === true);

    const change = await call("POST", "/api/auth/change-password", { currentPassword: password, newPassword }, T1);
    const T2 = change.data && change.data.token;
    check("changing the password returns 200 and a new token", change.status === 200 && typeof T2 === "string", "got " + change.status);

    const stale = await me(T1);
    check("the old token stops working after the change (401)", stale.status === 401 && /password/i.test(stale.data.error.message), "got " + stale.status);
    check("the new token works (200)", (await me(T2)).status === 200);
    check("a token without a version stops working too (401)", (await me(sign({}))).status === 401);
    check("on a public page the old token counts as a visitor (200, not saved)", (await call("GET", "/api/jobs/" + jobId, undefined, T1)).data.job.saved === false);
    check("on a public page the new token still shows the saved job", (await call("GET", "/api/jobs/" + jobId, undefined, T2)).data.job.saved === true);
    check("logging in again with the new password works", (await call("POST", "/api/auth/login", { email: "secuser" + suffix, password: newPassword })).status === 200);

    check("the database version is 1", (await prisma.user.findUnique({ where: { id: userId } })).tokenVersion === 1);
    check("the version is never sent to the browser", !JSON.stringify((await me(T2)).data).includes("tokenVersion"));

    const change2 = await call("POST", "/api/auth/change-password", { currentPassword: newPassword, newPassword: third }, T2);
    check("a second change works and ends the previous token", change2.status === 200 && (await me(T2)).status === 401 && (await me(change2.data.token)).status === 200);

    // A suspended account still answers 403, whatever token it holds
    await prisma.user.update({ where: { id: userId }, data: { status: "SUSPENDED" } });
    check("a suspended account answers 403 (also with an old token)", (await me(change2.data.token)).status === 403 && (await me(T1)).status === 403);
    await prisma.user.update({ where: { id: userId }, data: { status: "ACTIVE" } });

    // ---------- General protections ----------
    const health = await fetch(ROOT + "/api/health");
    check("security headers are present and the framework is hidden", health.headers.get("x-content-type-options") === "nosniff" && !health.headers.has("x-powered-by") && health.headers.has("x-frame-options"));

    const missing = await call("GET", "/api/does-not-exist");
    check("errors never show file paths or stack traces", missing.status === 404 && !/node_modules|\.js:\d+|at \w+/.test(missing.text));

    const blocked = await fetch(ROOT + "/api/health", { headers: { Origin: "http://evil.example.com" } });
    check("another website is not allowed by CORS", blocked.headers.get("access-control-allow-origin") !== "http://evil.example.com" && blocked.headers.get("access-control-allow-origin") !== "*");

    const admin = await call("GET", "/api/admin/users", undefined, T1);
    check("a seeker still cannot reach admin routes", admin.status === 401 || admin.status === 403);

    // ---------- Search indexes ----------
    const ext = await prisma.$queryRaw`SELECT count(*)::int AS n FROM pg_extension WHERE extname = 'pg_trgm'`;
    check("the pg_trgm extension is installed", ext[0].n === 1);
    const indexes = await prisma.$queryRaw`SELECT count(*)::int AS n FROM pg_indexes WHERE indexdef ILIKE '%gin_trgm_ops%'`;
    check("the 7 trigram search indexes exist", indexes[0].n >= 7, "found " + indexes[0].n);
    check("search still works with the indexes", (await call("GET", "/api/jobs?search=react")).status === 200);
  } finally {
    // Saved jobs and notifications are removed together with the user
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