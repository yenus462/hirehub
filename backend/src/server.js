const app = require("./app");
const env = require("./config/env");

const server = app.listen(env.port, () => {
  console.log("HireHub API is running on port " + env.port + " (" + env.nodeEnv + ")");
});

// Containers stop an app by sending SIGTERM. Closing cleanly lets requests finish first.
function shutdown() {
  server.close(() => process.exit(0));
}

process.on("SIGINT", shutdown);
process.on("SIGTERM", shutdown);