// Compares your computer's clock with a real server's clock.
// Cloudinary refuses uploads when the difference is more than 1 hour.
// Usage (from the backend folder):  npm run check:clock

async function main() {
  const response = await fetch("https://api.cloudinary.com/", { method: "HEAD" });
  const header = response.headers.get("date");
  if (!header) {
    console.log("The server did not send its time. Check your internet connection.");
    process.exit(1);
  }

  const serverTime = new Date(header);
  const minutes = Math.round((Date.now() - serverTime.getTime()) / 60000);

  console.log("Your computer says: " + new Date().toISOString());
  console.log("The server says:    " + serverTime.toISOString());
  console.log("Difference:         " + minutes + " minutes");

  if (Math.abs(minutes) > 10) {
    console.log("\nFAIL  Your clock is wrong. Fix it in Settings, Time & language, Date & time, then run this again.");
    process.exit(1);
  }
  console.log("\nPASS  Your clock is correct. Uploads will work.");
}

main().catch((error) => {
  console.error("Could not run the check:", error.message);
  process.exit(1);
});