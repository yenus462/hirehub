const rateLimit = require("express-rate-limit");
const env = require("../config/env");

// General limit for the whole API
const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: env.apiRateLimit,
  standardHeaders: "draft-7",
  legacyHeaders: false,
  message: { error: { message: "Too many requests. Please try again later." } },
});

// Strict limit for login and register
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: env.authRateLimit,
  standardHeaders: "draft-7",
  legacyHeaders: false,
  message: { error: { message: "Too many login attempts. Please try again in 15 minutes." } },
});

// Strict limit for file uploads: free file storage is small, so one visitor cannot fill it
const uploadLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: env.uploadRateLimit,
  standardHeaders: "draft-7",
  legacyHeaders: false,
  message: { error: { message: "Too many uploads. Please try again in 15 minutes." } },
});

module.exports = { apiLimiter, authLimiter, uploadLimiter };