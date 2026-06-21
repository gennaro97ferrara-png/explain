const { all, get, run } = require("../models/db");

const blockedSignals = ["idiota", "spam", "compra", "seguimi", "http://", "https://"];

function isValidQuestion(question) {
  const value = String(question || "").trim();
  if (value.length < 6 || value.length > 280) return false;
  if (!value.includes("?")) return false;
  return !blockedSignals.some((signal) => value.toLowerCase().includes(signal));
}

async function listQuestions(req, res) {
  const questions = await all(
    `SELECT questions.*, users.username, users.display_name
     FROM questions JOIN users ON users.id = questions.user_id
     WHERE video_id = ? AND status = 'visible'
     ORDER BY questions.created_at DESC`,
    [req.params.id]
  );
  return res.json({ questions });
}

async function createQuestion(req, res) {
  const { question } = req.body;
  if (!isValidQuestion(question)) return res.status(400).json({ error: "Sono ammesse solo domande pertinenti, senza link o promozione." });
  const result = await run("INSERT INTO questions (video_id, user_id, question) VALUES (?, ?, ?)", [req.params.id, req.user.id, question.trim()]);
  return res.status(201).json({ question: await get("SELECT * FROM questions WHERE id = ?", [result.id]) });
}

async function answerQuestion(req, res) {
  const { answer_text, answer_video_id } = req.body;
  if (!answer_text && !answer_video_id) return res.status(400).json({ error: "Risposta testuale o video obbligatori" });
  const result = await run(
    "INSERT INTO answers (question_id, user_id, answer_text, answer_video_id) VALUES (?, ?, ?, ?)",
    [req.params.id, req.user.id, answer_text || "", answer_video_id || null]
  );
  return res.status(201).json({ answer: await get("SELECT * FROM answers WHERE id = ?", [result.id]) });
}

module.exports = { answerQuestion, createQuestion, isValidQuestion, listQuestions };
