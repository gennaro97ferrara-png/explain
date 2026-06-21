require("dotenv").config();

const config = {
  port: Number(process.env.PORT || 4000),
  databaseUrl: process.env.DATABASE_URL || "./explain.sqlite",
  jwtSecret: process.env.JWT_SECRET || "dev-secret",
  uploadDir: process.env.UPLOAD_DIR || "./uploads",
  publicBaseUrl: process.env.PUBLIC_BASE_URL || "http://localhost:4000",
  autoApproveSafeContent: process.env.AUTO_APPROVE_SAFE_CONTENT !== "false"
};

module.exports = { config };
