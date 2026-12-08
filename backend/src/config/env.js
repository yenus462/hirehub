// One place that reads environment variables. Every other file imports this,
// so there are no scattered process.env calls and no hardcoded addresses.
require("dotenv").config();

const env = {
  nodeEnv: process.env.NODE_ENV || "development",
  port: Number(process.env.PORT) || 5000,
  // The one frontend address allowed to call this API. A trailing slash is removed.
  clientUrl: (process.env.CLIENT_URL || "http://localhost:5173").replace(/\/+$/, ""),
};

module.exports = env;