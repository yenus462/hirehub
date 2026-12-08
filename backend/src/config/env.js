// One place that reads environment variables. Every other file imports this,
// so there are no scattered process.env calls and no hardcoded addresses.
require("dotenv").config();

const nodeEnv = process.env.NODE_ENV || "development";

const env = {
  nodeEnv,
  isProduction: nodeEnv === "production",
  port: Number(process.env.PORT) || 5000,
  // The one frontend address allowed to call this API. A trailing slash is removed.
  clientUrl: (process.env.CLIENT_URL || "http://localhost:5173").replace(/\/+$/, ""),
  // Requests allowed per 15 minutes per visitor. Production keeps the defaults.
  apiRateLimit: Number(process.env.API_RATE_LIMIT) || 300,
  authRateLimit: Number(process.env.AUTH_RATE_LIMIT) || 10,
};

module.exports = env;