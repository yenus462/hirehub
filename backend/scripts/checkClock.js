// Compares your computer's clock with real servers' clocks. Cloudinary refuses uploads when the
// difference is more than 1 hour. Three servers are asked and the middle answer counts, because a
// single cached answer can carry an old date.
// Usage (from the backend folder):  npm run check:clock
const SOURCES = ["https://www.google.com/generate_204", "https://api.github.com/", "https://api.cloudinary.com/"];

// How many minutes the computer is AHEAD of the server (negative means behind). null if unreachable.
async function offsetMinutes(url) {
  try {
    const response = await fetch(url + "?t=" + Date.now(), { method: "HEAD", cache: "no-store", signal: AbortSignal.timeout(8000) });
    const header = response.headers.get("date");
    if (!header) return null;
    const ageSeconds = Number(response.headers.get("age")) || 0; // a cached answer says how old it is
    return (Date.now() - (new Date(header).getTime() + ageSeconds * 1000)) / 60000;
  } catch {
    return null;
  }
}

async function main() {
  const answers = (await Promise.all(SOURCES.map(offsetMinutes))).filter((value) => value !== null).sort((a, b) => a - b);

  if (answers.length === 0) {
    console.log("FAIL  No server answered. Check your internet connection.");
    console.log("\nResult: 0 passed, 1 failed");
    return 1;
  }

  const middle = answers[Math.floor(answers.length / 2)];
  console.log("Your computer says: " + new Date().toISOString());
  console.log("Difference from real servers: about " + Math.round(middle) + " minutes (" + answers.length + " server(s) answered)");

  if (Math.abs(middle) > 10) {
    console.log("FAIL  Your clock is wrong. Fix it in Settings, Time & language, Date & time (Set time automatically, then Sync now).");
    console.log("\nResult: 0 passed, 1 failed");
    return 1;
  }

  console.log("PASS  Your clock is correct. Uploads will work.");
  console.log("\nResult: 1 passed, 0 failed");
  return 0;
}

main().then((code) => process.exit(code));