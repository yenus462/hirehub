const express = require("express");
const helmet = require("helmet");
const cors = require("cors");
const env = require("./config/env");
const prisma = require("./config/prisma");
const { apiLimiter } = require("./middleware/rateLimiters");
const { notFound, errorHandler } = require("./middleware/errorHandler");
const authRoutes = require("./routes/authRoutes");
const adminRoutes = require("./routes/adminRoutes");
const recruiterRoutes = require("./routes/recruiterRoutes");
const seekerRoutes = require("./routes/seekerRoutes");
const applicationRoutes = require("./routes/applicationRoutes");
const notificationRoutes = require("./routes/notificationRoutes");
const recommendationRoutes = require("./routes/recommendationRoutes");
const companyRoutes = require("./routes/companyRoutes");
const jobRoutes = require("./routes/jobRoutes");
const savedJobRoutes = require("./routes/savedJobRoutes");
const referenceRoutes = require("./routes/referenceRoutes");
const roleCheckRoutes = require("./routes/roleCheckRoutes");
const uploadCheckRoutes = require("./routes/uploadCheckRoutes");

const app = express();

// Behind a hosting proxy (Render later), trust one proxy so visitor addresses are real
app.set("trust proxy", 1);

// Security headers
app.use(helmet());

// Only our frontend may call this API from a browser
app.use(cors({ origin: env.clientUrl }));

// Pages with longer text (job descriptions, profile texts, cover letters) get a larger JSON limit.
// This MUST come before the general parser: once a body has been read, the next parser skips it.
app.use(["/api/recruiter", "/api/seeker", "/api/applications"], express.json({ limit: "64kb" }));

// Everything else: small JSON bodies only
app.use(express.json({ limit: "10kb" }));

app.get("/", (req, res) => {
  res.send("HireHub API is running");
});

// Health checks come before the rate limiter, so hosts and Docker can call them often
app.get("/api/health", (req, res) => {
  res.json({ status: "ok", service: "hirehub-api", time: new Date().toISOString() });
});

app.get("/api/health/db", async (req, res) => {
  await prisma.$queryRaw`SELECT 1`;
  res.json({ status: "ok", database: "connected" });
});

// Everything else under /api shares the general rate limit
app.use("/api", apiLimiter);

app.use("/api/auth", authRoutes);
app.use("/api/admin", adminRoutes);
app.use("/api/recruiter", recruiterRoutes);
app.use("/api/seeker", seekerRoutes);
app.use("/api/applications", applicationRoutes);
app.use("/api/notifications", notificationRoutes);
app.use("/api/recommendations", recommendationRoutes);
app.use("/api/companies", companyRoutes);
app.use("/api/jobs", jobRoutes);
app.use("/api/saved-jobs", savedJobRoutes);
app.use("/api", referenceRoutes);

// Test routes. Never available in production.
if (!env.isProduction) {
  app.use("/api/_check/upload", uploadCheckRoutes);
  app.use("/api/_check", roleCheckRoutes);
}

// Feature routes are added here in later tasks

// These two must stay last
app.use(notFound);
app.use(errorHandler);

module.exports = app;