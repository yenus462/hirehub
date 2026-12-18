// Adds "CREATE EXTENSION IF NOT EXISTS pg_trgm;" to the top of the newest migration.
// Usage (from the backend folder, right after prisma migrate dev --create-only):  node scripts/prependTrgm.js
const fs = require("fs");
const path = require("path");

const root = path.join(__dirname, "..", "prisma", "migrations");
const newest = fs.readdirSync(root).filter((name) => fs.statSync(path.join(root, name)).isDirectory()).sort().pop();
const file = path.join(root, newest, "migration.sql");
const sql = fs.readFileSync(file, "utf8");

if (sql.includes("pg_trgm")) {
  console.log("Already contains the extension line: " + newest);
} else {
  fs.writeFileSync(file, "-- Trigram search needs this extension\nCREATE EXTENSION IF NOT EXISTS pg_trgm;\n\n" + sql);
  console.log("Added the extension line to " + newest);
}