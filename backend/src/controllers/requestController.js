const { all, get, run } = require("../models/db");
const { categories } = require("../utils/categories");

async function createRequest(req, res) {
  const { title, description, category } = req.body;
  if (!title || !title.toLowerCase().startsWith("spiegatemi")) return res.status(400).json({ error: "La richiesta deve iniziare con Spiegatemi" });
  if (!categories.includes(category)) return res.status(400).json({ error: "Categoria non valida" });
  const result = await run(
    "INSERT INTO explanation_requests (user_id, title, description, category) VALUES (?, ?, ?, ?)",
    [req.user.id, title.trim(), description || "", category]
  );
  return res.status(201).json({ request: await get("SELECT * FROM explanation_requests WHERE id = ?", [result.id]) });
}

async function listRequests(_req, res) {
  const requests = await all(
    `SELECT explanation_requests.*, users.username
     FROM explanation_requests JOIN users ON users.id = explanation_requests.user_id
     ORDER BY vote_count DESC, explanation_requests.created_at DESC`
  );
  return res.json({ requests });
}

async function voteRequest(req, res) {
  await run("INSERT OR IGNORE INTO request_votes (request_id, user_id) VALUES (?, ?)", [req.params.id, req.user.id]);
  await run(
    "UPDATE explanation_requests SET vote_count = (SELECT COUNT(*) FROM request_votes WHERE request_id = ?), updated_at = CURRENT_TIMESTAMP WHERE id = ?",
    [req.params.id, req.params.id]
  );
  return res.json({ request: await get("SELECT * FROM explanation_requests WHERE id = ?", [req.params.id]) });
}

async function answerRequestWithVideo(req, res) {
  const { video_id } = req.body;
  const video = await get("SELECT * FROM videos WHERE id = ? AND user_id = ?", [video_id, req.user.id]);
  if (!video) return res.status(404).json({ error: "Video non trovato o non tuo" });
  await run("INSERT INTO request_answers (request_id, video_id, user_id) VALUES (?, ?, ?)", [req.params.id, video_id, req.user.id]);
  await run("UPDATE explanation_requests SET status = 'answered', updated_at = CURRENT_TIMESTAMP WHERE id = ?", [req.params.id]);
  return res.status(201).json({ answered: true });
}

module.exports = { answerRequestWithVideo, createRequest, listRequests, voteRequest };
