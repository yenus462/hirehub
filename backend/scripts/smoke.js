// Read-only smoke test of a LIVE deployment. It creates nothing.
// Usage (from the backend folder):  npm run smoke -- https://your-api.onrender.com https://your-site.vercel.app
const [api, web] = process.argv.slice(2).map((url) => (url || "").replace(/\/+$/, ""));

if (!api || !web) {
  console.log("Usage: npm run smoke -- <api address> <website address>");
  process.exit(1);
}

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

async function get(url, headers = {}) {
  // The first request may wake a sleeping free server, so we wait up to 90 seconds
  const response = await fetch(url, { headers, signal: AbortSignal.timeout(90000) });
  const text = await response.text();
  let data = null;
  try {
    data = JSON.parse(text);
  } catch {
    data = null;
  }
  return { status: response.status, headers: response.headers, text, data };
}

async function main() {
  console.log("Waking the API (this can take up to a minute on a free server)...");
  const health = await get(api + "/api/health");
  check("the API health answers ok", health.status === 200 && health.data && health.data.status === "ok", "got " + health.status);

  const db = await get(api + "/api/health/db");
  check("the API reaches the database", db.status === 200 && db.data && db.data.database === "connected", "got " + db.status);

  const categories = await get(api + "/api/categories");
  check("the production seed ran (at least 11 categories)", categories.status === 200 && categories.data.categories.length >= 11, "got " + (categories.data && categories.data.categories ? categories.data.categories.length : categories.status));

  check("the public job list answers", (await get(api + "/api/jobs")).status === 200);
  check("test routes are off in production (404)", (await get(api + "/api/_check/seeker")).status === 404);
  check("admin routes need a login (401)", (await get(api + "/api/admin/users")).status === 401);
  check("the API hides its framework and sends nosniff", !health.headers.has("x-powered-by") && health.headers.get("x-content-type-options") === "nosniff");

  const allowed = await get(api + "/api/health", { Origin: web });
  check("CORS allows the website", allowed.headers.get("access-control-allow-origin") === web, "got " + allowed.headers.get("access-control-allow-origin"));
  const blocked = await get(api + "/api/health", { Origin: "https://evil.example.com" });
  check("CORS refuses another website", blocked.headers.get("access-control-allow-origin") !== "https://evil.example.com" && blocked.headers.get("access-control-allow-origin") !== "*");

  const home = await get(web + "/");
  check("the website opens", home.status === 200 && home.text.includes('id="root"'), "got " + home.status);
  const deep = await get(web + "/jobs/1");
  check("a deep link opens the app, not a 404", deep.status === 200 && deep.text.includes('id="root"'), "got " + deep.status);
  const csp = home.headers.get("content-security-policy") || "";
  check("the website sends a content security policy that allows this API", csp.includes("script-src 'self'") && csp.includes(api), csp ? "the policy does not mention " + api : "no policy header");

  console.log("\nResult: " + passed + " passed, " + failed + " failed");
  process.exit(failed === 0 ? 0 : 1);
}

main().catch((error) => {
  console.error("Could not run the smoke test:", error.message);
  process.exit(1);
});