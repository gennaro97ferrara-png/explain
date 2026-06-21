const { all, get, run } = require("../models/db");

async function findVideoByHash(fileHash) {
  return get("SELECT * FROM videos WHERE file_hash = ?", [fileHash]);
}

async function findVideoById(id) {
  return get(
    `SELECT videos.*, users.username, users.display_name
     FROM videos JOIN users ON users.id = videos.user_id
     WHERE videos.id = ?`,
    [id]
  );
}

async function createVideo(input) {
  const result = await run(
    `INSERT INTO videos
      (user_id, file_url, thumbnail_url, title, description_internal, category, source_text, source_url, status, rejection_reason, file_hash, duration_seconds)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      input.user_id,
      input.file_url,
      input.thumbnail_url || "",
      input.title,
      input.description_internal,
      input.category,
      input.source_text,
      input.source_url || "",
      input.status || "pending",
      input.rejection_reason || "",
      input.file_hash,
      input.duration_seconds || 0
    ]
  );
  return findVideoById(result.id);
}

async function updateVideoStatus(id, status, reason = "") {
  await run("UPDATE videos SET status = ?, rejection_reason = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?", [status, reason, id]);
  return findVideoById(id);
}

// Chiamata al termine della transcodifica in background: aggiorna il file
// ottimizzato e applica lo stato di moderazione definitivo (esce da 'pending').
async function finalizeVideo(id, { file_url, status, rejection_reason }) {
  await run(
    "UPDATE videos SET file_url = ?, status = ?, rejection_reason = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?",
    [file_url, status, rejection_reason || "", id]
  );
  return findVideoById(id);
}

async function listVideosByUser(userId) {
  return all("SELECT * FROM videos WHERE user_id = ? ORDER BY created_at DESC", [userId]);
}

async function deleteVideo(id) {
  return run("DELETE FROM videos WHERE id = ?", [id]);
}

async function listAdminVideos(status) {
  const params = [];
  let sql = `SELECT videos.*, users.username FROM videos JOIN users ON users.id = videos.user_id`;
  if (status) {
    sql += " WHERE videos.status = ?";
    params.push(status);
  }
  sql += " ORDER BY videos.created_at DESC";
  return all(sql, params);
}

module.exports = { createVideo, deleteVideo, finalizeVideo, findVideoByHash, findVideoById, listAdminVideos, listVideosByUser, updateVideoStatus };
