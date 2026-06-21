const cors = require("cors");
const express = require("express");
const path = require("path");
const { config } = require("./config");
const adminRoutes = require("./routes/adminRoutes");
const authRoutes = require("./routes/authRoutes");
const feedRoutes = require("./routes/feedRoutes");
const premiumRoutes = require("./routes/premiumRoutes");
const profileRoutes = require("./routes/profileRoutes");
const questionRoutes = require("./routes/questionRoutes");
const requestRoutes = require("./routes/requestRoutes");
const videoRoutes = require("./routes/videoRoutes");
const walletRoutes = require("./routes/walletRoutes");

function createApp() {
  const app = express();
  app.use(cors());
  app.use(express.json());
  app.use("/uploads", express.static(path.resolve(config.uploadDir)));
  app.get("/health", (_req, res) => res.json({ ok: true, product: "Explain" }));
  app.use("/auth", authRoutes);
  app.use("/feed", feedRoutes);
  app.use("/videos", videoRoutes);
  app.use("/questions", questionRoutes);
  app.use("/requests", requestRoutes);
  app.use("/users", profileRoutes);
  app.use("/premium", premiumRoutes);
  app.use("/wallet", walletRoutes);
  app.use("/admin", adminRoutes);
  return app;
}

module.exports = { createApp };
