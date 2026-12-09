// Small helpers shared by the API check scripts. The server must be running (npm start).
const env = require("../config/env");

const ROOT = "http://localhost:" + env.port;

// Counts passes and failures and prints one line per check
function createRunner() {
  let passed = 0;
  let failed = 0;

  return {
    check(name, condition, extra) {
      if (condition) {
        passed++;
        console.log("PASS  " + name);
      } else {
        failed++;
        console.log("FAIL  " + name + (extra ? "  -> " + extra : ""));
      }
    },
    finish() {
      console.log("\nResult: " + passed + " passed, " + failed + " failed");
      return failed === 0 ? 0 : 1;
    },
  };
}

// Sends a request. path starts with /api. Returns { status, data, text }.
async function call(method, path, body, token, extraHeaders = {}) {
  const headers = { ...extraHeaders };
  if (body !== undefined) headers["Content-Type"] = "application/json";
  if (token) headers.Authorization = "Bearer " + token;

  const res = await fetch(ROOT + path, {
    method,
    headers,
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });

  const text = await res.text();
  let data = null;
  try {
    data = JSON.parse(text);
  } catch (error) {
    data = null;
  }
  return { status: res.status, data, text };
}

module.exports = { ROOT, createRunner, call };