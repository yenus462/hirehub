// Runs the backend check suite against the Docker containers.
// It reads the ROOT .env (never prints it), points the checks at the container database, and runs check:all.
// Usage (from the hirehub folder, after the test override is up):
//   node scripts/checkDocker.js            runs every check
//   node scripts/checkDocker.js jobs apply runs only those
const fs = require("fs");
const path = require("path");
const { spawnSync } = require("child_process");

const root = path.join(__dirname, "..");

function readEnv(file) {
  const values = {};
  if (!fs.existsSync(file)) return values;
  for (const line of fs.readFileSync(file, "utf8").split(/\r?\n/)) {
    const match = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)$/);
    if (match) values[match[1]] = match[2].trim().replace(/^(["'])(.*)\1$/, "$2");
  }
  return values;
}

const values = readEnv(path.join(root, ".env"));
if (!values.POSTGRES_PASSWORD || !values.JWT_SECRET) {
  console.log("The root .env is missing values. Run: node scripts/setupDockerEnv.js");
  process.exit(1);
}

// These values reach the checks through the environment, and they win over backend/.env
const env = {
  ...process.env,
  DATABASE_URL: "postgresql://hirehub:" + values.POSTGRES_PASSWORD + "@127.0.0.1:5433/hirehub?schema=public",
  JWT_SECRET: values.JWT_SECRET,
  CLIENT_URL: values.CLIENT_URL || "http://localhost:8080",
  PORT: "5000",
};
if (values.ADMIN_PASSWORD) env.ADMIN_PASSWORD = values.ADMIN_PASSWORD;

const extra = process.argv.slice(2);
const args = ["run", "check:all"].concat(extra.length > 0 ? ["--", ...extra] : []);

console.log("Running the checks against the containers (API on 5000, database on 5433)...\n");
const result = spawnSync("npm", args, { cwd: path.join(root, "backend"), env, stdio: "inherit", shell: true });
process.exit(result.status === null ? 1 : result.status);