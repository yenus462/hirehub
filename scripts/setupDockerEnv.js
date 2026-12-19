// Creates (or completes) the ROOT .env file that Docker Compose reads.
// It copies ADMIN_PASSWORD and the CLOUDINARY_* values from backend/.env, and generates a new random
// POSTGRES_PASSWORD and JWT_SECRET. It never prints a secret and never changes a value that already exists.
// Usage (from the hirehub folder):  node scripts/setupDockerEnv.js
const fs = require("fs");
const path = require("path");
const crypto = require("crypto");

const root = path.join(__dirname, "..");

// Reads KEY="value" or KEY=value lines into an object
function readEnv(file) {
  const values = {};
  if (!fs.existsSync(file)) return values;
  for (const line of fs.readFileSync(file, "utf8").split(/\r?\n/)) {
    const match = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)$/);
    if (match) values[match[1]] = match[2].trim().replace(/^(["'])(.*)\1$/, "$2");
  }
  return values;
}

const existing = readEnv(path.join(root, ".env"));
const local = readEnv(path.join(root, "backend", ".env"));
const lines = [];

// Single quotes keep every character literal, so a "$" in a password is never changed by Compose
function add(key, value) {
  if (existing[key] !== undefined || !value) return;
  if (value.includes("'")) {
    console.log("Skipped " + key + ": it contains a single quote, which this file cannot hold. Change that value first.");
    return;
  }
  lines.push(key + "='" + value + "'");
}

add("POSTGRES_PASSWORD", crypto.randomBytes(16).toString("hex")); // letters and digits only, safe inside a database address
add("JWT_SECRET", crypto.randomBytes(48).toString("hex"));
add("ADMIN_PASSWORD", local.ADMIN_PASSWORD);
add("CLOUDINARY_CLOUD_NAME", local.CLOUDINARY_CLOUD_NAME);
add("CLOUDINARY_API_KEY", local.CLOUDINARY_API_KEY);
add("CLOUDINARY_API_SECRET", local.CLOUDINARY_API_SECRET);
add("CLIENT_URL", "http://localhost:8080");
add("VITE_API_URL", "http://localhost:5000/api");

if (!existing.ADMIN_PASSWORD && !local.ADMIN_PASSWORD) {
  console.log("ADMIN_PASSWORD was not found in backend/.env. Add it to the root .env by hand: ADMIN_PASSWORD='your password'");
}

if (lines.length === 0) {
  console.log("The root .env already has every value. Nothing changed.");
} else {
  const file = path.join(root, ".env");
  const current = fs.existsSync(file) ? fs.readFileSync(file, "utf8") : "";
  fs.appendFileSync(file, (current && !current.endsWith("\n") ? "\n" : "") + lines.join("\n") + "\n");
  console.log("Added " + lines.length + " value(s) to the root .env: " + lines.map((line) => line.split("=")[0]).join(", "));
}