// One place that reads environment variables. Every other file imports this,
// so there are no scattered process.env calls and no hardcoded addresses.
require("dotenv").config();

const nodeEnv = process.env.NODE_ENV || "development";

// The server refuses to start with a missing, weak or example secret
const jwtSecret = process.env.JWT_SECRET || "";
if (jwtSecret.length < 32 || jwtSecret.includes("replace-with")) {
  throw new Error(
    "JWT_SECRET is missing, too short or still the example value (use at least 32 random characters). Run: node scripts/setupEnv.js"
  );
}

// In production the frontend address must be set on purpose. A forgotten value would silently break CORS.
if (nodeEnv === "production" && !process.env.CLIENT_URL) {
  throw new Error("CLIENT_URL must be set in production (the address of the website, for example https://hirehub.vercel.app).");
}

// File storage is optional at startup. Without it, uploads answer 503.
const cloudinary = {
  cloudName: process.env.CLOUDINARY_CLOUD_NAME || "",
  apiKey: process.env.CLOUDINARY_API_KEY || "",
  apiSecret: process.env.CLOUDINARY_API_SECRET || "",
};
cloudinary.configured = Boolean(cloudinary.cloudName && cloudinary.apiKey && cloudinary.apiSecret);

const env = {
  nodeEnv,
  isProduction: nodeEnv === "production",
  port: Number(process.env.PORT) || 5000,
  // The one frontend address allowed to call this API. A trailing slash is removed.
  clientUrl: (process.env.CLIENT_URL || "http://localhost:5173").replace(/\/+$/, ""),
  jwtSecret,
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || "7d",
  cloudinary,
  // Requests allowed per 15 minutes per visitor. Production keeps the defaults.
  apiRateLimit: Number(process.env.API_RATE_LIMIT) || 300,
  authRateLimit: Number(process.env.AUTH_RATE_LIMIT) || 10,
  uploadRateLimit: Number(process.env.UPLOAD_RATE_LIMIT) || 20,
};

module.exports = env;