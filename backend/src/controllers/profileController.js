const { all, get } = require("../models/db");

async function getProfile(req, res) {
  const user = await get(
    "SELECT id, username, display_name, bio, categories_json, reputation_score, created_at FROM users WHERE username = ?",
    [req.params.username]
  );
  if (!user) return res.status(404).json({ error: "Profilo non trovato" });
  return res.json({ profile: { ...user, categories: JSON.parse(user.categories_json || "[]") } });
}

async function userVideos(req, res) {
  const user = await get("SELECT id FROM users WHERE username = ?", [req.params.username]);
  if (!user) return res.status(404).json({ error: "Profilo non trovato" });
  const videos = await all("SELECT * FROM videos WHERE user_id = ? AND status = 'approved' ORDER BY created_at DESC", [user.id]);
  return res.json({ videos });
}

module.exports = { getProfile, userVideos };
