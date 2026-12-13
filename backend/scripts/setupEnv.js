// Adds any MISSING variables to backend/.env. It never changes a variable that already exists.
// Usage (from the backend folder):  node scripts/setupEnv.js

const fs = require("fs");
const crypto = require("crypto");
const readline = require("readline");

const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
const ask = (question) => new Promise((resolve) => rl.question(question, resolve));

function readKeys(text) {
  const keys = new Set();
  for (const line of text.split(/\r?\n/)) {
    const match = line.match(/^\s*([A-Z0-9_]+)\s*=/);
    if (match) keys.add(match[1]);
  }
  return keys;
}

async function main() {
  const existing = fs.existsSync(".env") ? fs.readFileSync(".env", "utf8") : "";
  const keys = readKeys(existing);
  const additions = [];

  if (!keys.has("DATABASE_URL")) {
    const dbPassword = (await ask("Your local PostgreSQL password: ")).trim();
    additions.push(
      'DATABASE_URL="postgresql://postgres:' + encodeURIComponent(dbPassword) + '@127.0.0.1:5432/hirehub?schema=public"'
    );
  }

  if (!keys.has("ADMIN_PASSWORD")) {
    const adminPassword = (await ask("Choose a password for the HireHub admin account (8+ characters): ")).trim();
    if (adminPassword.length < 8) {
      console.log("The admin password must be at least 8 characters. Nothing was changed.");
      rl.close();
      return;
    }
    additions.push('ADMIN_PASSWORD="' + adminPassword + '"');
  }

  if (!keys.has("JWT_SECRET")) additions.push('JWT_SECRET="' + crypto.randomBytes(48).toString("hex") + '"');
  if (!keys.has("JWT_EXPIRES_IN")) additions.push('JWT_EXPIRES_IN="7d"');

  // Local testing only. Production leaves these out and uses the safe defaults.
  if (!keys.has("API_RATE_LIMIT")) additions.push('API_RATE_LIMIT="5000"');
  if (!keys.has("AUTH_RATE_LIMIT")) additions.push('AUTH_RATE_LIMIT="100"');
  if (!keys.has("UPLOAD_RATE_LIMIT")) additions.push('UPLOAD_RATE_LIMIT="1000"');

  // Cloudinary (file storage). Optional: answer n to skip.
  const cloudKeys = ["CLOUDINARY_CLOUD_NAME", "CLOUDINARY_API_KEY", "CLOUDINARY_API_SECRET"];
  if (cloudKeys.some((key) => !keys.has(key))) {
    const answer = (await ask("Add Cloudinary file-storage settings now? (y/n): ")).trim().toLowerCase();
    if (answer === "y") {
      const values = {
        CLOUDINARY_CLOUD_NAME: (await ask("Cloudinary cloud name: ")).trim(),
        CLOUDINARY_API_KEY: (await ask("Cloudinary API key: ")).trim(),
        CLOUDINARY_API_SECRET: (await ask("Cloudinary API secret: ")).trim(),
      };
      if (Object.values(values).every(Boolean)) {
        for (const key of cloudKeys) {
          if (!keys.has(key)) additions.push(key + '="' + values[key] + '"');
        }
      } else {
        console.log("Cloudinary skipped: all three values are required.");
      }
    }
  }

  rl.close();

  if (additions.length === 0) {
    console.log(".env already has every variable. Nothing changed.");
    return;
  }

  const separator = existing.length > 0 && !existing.endsWith("\n") ? "\n" : "";
  fs.appendFileSync(".env", separator + additions.join("\n") + "\n");
  console.log("Added " + additions.length + " variable(s) to .env.");
}

main();