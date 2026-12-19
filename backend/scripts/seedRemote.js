// Seeds the PRODUCTION database from your own computer (administrator, categories, skills only).
// It asks for the database address and the admin password and uses them only for this command.
// Usage (from the backend folder):  npm run db:seed:remote     then type  cls  to clear the screen.
const readline = require("readline");

const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
const ask = (question) => new Promise((resolve) => rl.question(question, resolve));

async function main() {
  const url = (await ask("Production DATABASE_URL (from Neon): ")).trim();
  if (!/^postgres(ql)?:\/\//.test(url) || /localhost|127\.0\.0\.1/.test(url)) {
    console.log("That is not a remote PostgreSQL address. Nothing was changed.");
    rl.close();
    return;
  }

  const password = (await ask("A strong password for the production admin (12+ characters): ")).trim();
  rl.close();

  // Set before the seed loads, so they win over backend/.env
  process.env.DATABASE_URL = url;
  process.env.ADMIN_PASSWORD = password;
  require("../prisma/seedProduction.js");
}

main();