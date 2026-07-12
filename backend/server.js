const express = require("express");
const cors = require("cors");
const connectDB = require("./config/db");
const dotenv = require("dotenv");
dotenv.config();

const authRoutes = require("./routes/auth");
const assetRoutes = require("./routes/assets");
const issueRoutes = require("./routes/issues");
const dashboardRoutes = require("./routes/dashboard");
// const dns = require('node:dns');
// dns.setServers(['1.1.1.1', '8.8.8.8']);

const app = express();

app.use(cors({ origin: process.env.CLIENT_URL || "*" }));
app.use(express.json({ limit: "2mb" }));

app.get("/api/health", (req, res) => res.json({ status: "ok", service: "MaintainIQ API" }));

// Ensure DB connection before any route runs (cached after first connect) —
// required for serverless platforms like Vercel, where the module can be
// reused across invocations without app.listen ever being called.
// app.use(async (req, res, next) => {
//   try {
//     await connectDB();
//     next();
//   } catch (err) {
//     res.status(500).json({ message: "Database connection failed" });
//   }
// });
// connectDB();
const startServer = async () => {
  await connectDB();

  app.listen(PORT, () => {
    console.log(`MaintainIQ API running on port ${PORT}`);
  });
};

app.use("/api/auth", authRoutes);
app.use("/api/assets", assetRoutes);       // includes /api/assets/public/:code
app.use("/api", issueRoutes);              // includes /api/issues and /api/public/issues
app.use("/api/dashboard", dashboardRoutes);

app.use((req, res) => res.status(404).json({ message: "Route not found" }));

// eslint-disable-next-line no-unused-vars
app.use((err, req, res, next) => {
  console.error(err);
  res.status(500).json({ message: "Server error", error: err.message });
});

const PORT = process.env.PORT || 5000;

// Only start a traditional listener when run directly (local dev). On
// Vercel, api/index.js imports `app` and Vercel handles the listening.
// if (require.main === module) {
//   app.listen(PORT, () => console.log(`MaintainIQ API running on port ${PORT}`));
// }

// module.exports = app;

// app.listen(PORT, () => {
//     console.log(`MaintainIQ API running on port ${PORT}`);
// });

startServer();