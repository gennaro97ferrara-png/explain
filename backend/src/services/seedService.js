const bcrypt = require("bcryptjs");
const { get, run } = require("../models/db");

async function seed() {
  const existing = await get("SELECT id FROM users LIMIT 1");
  if (existing) return;

  const passwordHash = await bcrypt.hash("password123", 10);
  const adminHash = await bcrypt.hash("admin123", 10);
  await run(
    "INSERT INTO users (username, display_name, bio, email, password_hash, role, categories_json, reputation_score) VALUES (?, ?, ?, ?, ?, ?, ?, ?)",
    ["arianna", "Arianna", "Spiego economia e societa in modo breve.", "arianna@example.com", passwordHash, "explainer", JSON.stringify(["Economia", "Societa"]), 0.82]
  );
  await run(
    "INSERT INTO users (username, display_name, bio, email, password_hash, role) VALUES (?, ?, ?, ?, ?, ?)",
    ["admin", "Admin Explain", "Moderazione Explain", "admin@example.com", adminHash, "admin"]
  );

  // Niente video demo: il feed si popola con gli upload reali che passano dalla
  // pipeline di moderazione. In produzione lo storage sara S3/CDN.
}

module.exports = { seed };
