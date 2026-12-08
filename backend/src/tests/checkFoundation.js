// Checks the foundation. The server must be running (npm start).
// Usage:  npm run check:foundation

const { z } = require("zod");
const env = require("../config/env");
const validate = require("../middleware/validate");
const { paginationQuery } = require("../validators/common");
const { toSkipTake, buildPagination } = require("../utils/pagination");

const ROOT = "http://localhost:" + env.port;
let passed = 0;
let failed = 0;

function check(name, condition, extra) {
  if (condition) {
    passed++;
    console.log("PASS  " + name);
  } else {
    failed++;
    console.log("FAIL  " + name + (extra ? "  -> " + extra : ""));
  }
}

// Runs a middleware with a fake request and returns what it passed to next()
function runMiddleware(middleware, req) {
  return new Promise((resolve) => middleware(req, {}, (err) => resolve(err)));
}

async function request(method, path, options = {}) {
  const res = await fetch(ROOT + path, { method, ...options });
  const text = await res.text();
  let data = null;
  try {
    data = JSON.parse(text);
  } catch (error) {
    data = null;
  }
  return { status: res.status, headers: res.headers, data };
}

async function main() {
  // ---------- Validation middleware ----------
  const mw = validate({ body: z.object({ name: z.string().min(2) }), query: paginationQuery });

  const goodReq = { body: { name: "Abel" }, query: { page: "2" }, params: {} };
  const goodErr = await runMiddleware(mw, goodReq);
  check("valid input passes", goodErr === undefined);
  check("text '2' is converted to the number 2", goodReq.validated && goodReq.validated.query.page === 2);
  check("page size defaults to 10", goodReq.validated && goodReq.validated.query.pageSize === 10);

  const badErr = await runMiddleware(mw, { body: { name: "A" }, query: {}, params: {} });
  check("invalid input gives a 400 error", badErr && badErr.statusCode === 400);
  check("the error lists the invalid field", badErr && badErr.details && badErr.details[0].field === "name");

  const bigPage = await runMiddleware(mw, { body: { name: "Abel" }, query: { pageSize: "500" }, params: {} });
  check("a page size above 50 is rejected", bigPage && bigPage.statusCode === 400);

  const zeroPage = await runMiddleware(mw, { body: { name: "Abel" }, query: { page: "0" }, params: {} });
  check("page 0 is rejected", zeroPage && zeroPage.statusCode === 400);

  // ---------- Pagination helpers ----------
  check("toSkipTake(3, 10) skips 20", toSkipTake(3, 10).skip === 20 && toSkipTake(3, 10).take === 10);
  const info = buildPagination(2, 10, 25);
  check("buildPagination counts 3 pages for 25 rows", info.totalPages === 3 && info.total === 25);

  // ---------- The running server ----------
  const health = await request("GET", "/api/health");
  check("health returns 200", health.status === 200 && health.data.status === "ok", "got " + health.status);
  check("X-Powered-By header is hidden", !health.headers.has("x-powered-by"));
  check("X-Content-Type-Options is nosniff", health.headers.get("x-content-type-options") === "nosniff");

  const missing = await request("GET", "/api/nothing");
  check("unknown route returns 404 in the standard shape", missing.status === 404 && missing.data && typeof missing.data.error.message === "string");
  check("rate limit headers are present on /api routes", missing.headers.has("ratelimit") || missing.headers.has("ratelimit-policy"));

  const badJson = await request("POST", "/api/nothing", { headers: { "Content-Type": "application/json" }, body: "{ not json" });
  check("broken JSON returns 400", badJson.status === 400 && badJson.data.error.message === "Invalid JSON in request body.", "got " + badJson.status);

  const huge = await request("POST", "/api/nothing", {
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ text: "x".repeat(20000) }),
  });
  check("an oversized body returns 413", huge.status === 413, "got " + huge.status);

  const allowed = await request("GET", "/api/health", { headers: { Origin: env.clientUrl } });
  check("CORS allows the frontend address", allowed.headers.get("access-control-allow-origin") === env.clientUrl);
  const blocked = await request("GET", "/api/health", { headers: { Origin: "http://evil.example.com" } });
  const blockedValue = blocked.headers.get("access-control-allow-origin");
  check("CORS does not allow other addresses", blockedValue !== "http://evil.example.com" && blockedValue !== "*");

  console.log("\nResult: " + passed + " passed, " + failed + " failed");
  process.exit(failed === 0 ? 0 : 1);
}

main().catch((error) => {
  console.error("Could not run the checks. Is the server running (npm start)? ", error.message);
  process.exit(1);
});