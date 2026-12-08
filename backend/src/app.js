const express = require("express");
const helmet = require("helmet");
const cors = require("cors");
const env = require("./config/env");

const app = express();

// Behind a hosting proxy (Render later), trust one proxy so visitor addresses are real
app.set("trust proxy", 1);

// Security headers
app.use(helmet());

// Only our frontend may call this API from a browser
app.use(cors({ origin: env.clientUrl }));

// Read JSON bodies, but refuse very large ones
app.use(express.json({ limit: "10kb" }));

app.get("/", (req, res) => {
  res.send("HireHub API is running");
});

// Used by us now, and by Docker and hosting health checks later
app.get("/api/health", (req, res) => {
  res.json({ status: "ok", service: "hirehub-api", time: new Date().toISOString() });
});

module.exports = app;