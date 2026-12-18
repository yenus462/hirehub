// Runs the check scripts one after another and prints a summary.
// Usage (from the backend folder, server running):
//   npm run check:all                    runs every check
//   npm run check:all -- jobs apply      runs only check:jobs and check:apply
const { spawnSync } = require("child_process");
const pkg = require("../package.json");
const env = require("../src/config/env");

// These two do not need the server
const NO_SERVER = new Set(["check:database", "check:clock"]);

const all = Object.keys(pkg.scripts).filter((name) => name.startsWith("check:") && name !== "check:all");
const wanted = process.argv.slice(2).map((name) => "check:" + name.replace(/^check:/, ""));
const names = wanted.length > 0 ? wanted : all;

async function serverIsUp() {
  try {
    const response = await fetch("http://localhost:" + env.port + "/api/health", { signal: AbortSignal.timeout(3000) });
    return response.ok;
  } catch {
    return false;
  }
}

async function main() {
  const unknown = names.filter((name) => !all.includes(name));
  if (unknown.length > 0) {
    console.log("Unknown check(s): " + unknown.join(", ") + "\nAvailable: " + all.map((name) => name.replace("check:", "")).join(", "));
    return 1;
  }

  if (names.some((name) => !NO_SERVER.has(name)) && !(await serverIsUp())) {
    console.log("The server is not running. Start it in another terminal with: npm start");
    return 1;
  }

  const rows = [];
  for (const name of names) {
    const started = Date.now();
    const run = spawnSync("npm", ["run", name, "--silent"], { encoding: "utf8", shell: true, timeout: 5 * 60 * 1000 });
    const output = (run.stdout || "") + (run.stderr || "");
    const lines = output.split(/\r?\n/).filter(Boolean);
    const match = output.match(/Result: (\d+) passed, (\d+) failed/);

    let problems = lines.filter((line) => line.startsWith("FAIL") || /Could not run|NOTE|Error/.test(line)).slice(0, 8);
    // A check that crashed without any FAIL line: show the last lines it printed
    if (!match && problems.length === 0) problems = lines.slice(-6);

    const row = {
      name: name.replace("check:", ""),
      passed: match ? Number(match[1]) : 0,
      failed: match ? Number(match[2]) : 1,
      crashed: !match,
      seconds: ((Date.now() - started) / 1000).toFixed(1),
      problems,
      rateLimited: output.includes("got 429"),
    };
    rows.push(row);

    console.log((row.failed === 0 ? "PASS  " : "FAIL  ") + row.name.padEnd(16) + (row.crashed ? "did not finish" : row.passed + " passed, " + row.failed + " failed") + "  (" + row.seconds + "s)");
  }

  const failing = rows.filter((row) => row.failed > 0);
  console.log("\n" + rows.length + " checks, " + rows.reduce((sum, row) => sum + row.passed, 0) + " lines passed, " + failing.length + " check(s) with problems.");

  for (const row of failing) {
    console.log("\n--- " + row.name + " ---");
    for (const line of row.problems) console.log("  " + line);
    if (row.rateLimited) console.log("  Hint: a request was refused with 429. Raise API_RATE_LIMIT and AUTH_RATE_LIMIT in .env, restart, and run: npm run check:all -- " + row.name);
  }

  return failing.length === 0 ? 0 : 1;
}

main().then((code) => process.exit(code));