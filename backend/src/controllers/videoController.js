const fs = require("fs");
const path = require("path");
const { all, get, run } = require("../models/db");
const { categories } = require("../utils/categories");
const { hashFile } = require("../utils/hash");
const { recalculateScore } = require("../services/feedService");
const { decideModerationStatus, runContentChecks, storeVideoChecks } = require("../services/moderationService");
const { hasFfmpeg, transcodeToWebMp4 } = require("../services/transcodeService");
const videoRepository = require("../services/videoRepository");

const feedbackTypes = ["clear", "useful", "confused", "weak_source", "off_topic", "not_explaining"];

// Eseguita in background dopo la risposta: ottimizza il file (faststart +
// downscale) e poi applica la decisione di moderazione (il video esce da
// 'pending'). Se ffmpeg manca o fallisce, fallback al file originale.
async function finalizeUpload(videoId, originalPath, decision) {
  let fileUrl = `/uploads/${path.basename(originalPath)}`;

  // Per i video gia rifiutati non sprechiamo CPU a transcodificare.
  if (decision.status !== "rejected" && hasFfmpeg()) {
    const optimizedPath = originalPath.replace(/\.[^.]+$/, "") + "-opt.mp4";
    try {
      await transcodeToWebMp4(originalPath, optimizedPath);
      fileUrl = `/uploads/${path.basename(optimizedPath)}`;
      fs.unlink(originalPath, () => {}); // teniamo solo l'ottimizzato
    } catch (err) {
      console.error(`Transcodifica fallita per video ${videoId}, uso l'originale:`, err.message);
    }
  }

  await videoRepository.finalizeVideo(videoId, {
    file_url: fileUrl,
    status: decision.status,
    rejection_reason: decision.reason,
  });
}

async function uploadVideo(req, res) {
  const videoFile = req.files?.video?.[0];
  const thumbFile = req.files?.thumbnail?.[0];
  const cleanup = () => {
    if (videoFile) fs.unlink(videoFile.path, () => {});
    if (thumbFile) fs.unlink(thumbFile.path, () => {});
  };
  if (!videoFile) return res.status(400).json({ error: "Video obbligatorio" });
  const { title, description_internal, category, source_text, source_url, original_rights, duration } = req.body;
  if (!title || !category || !source_text || original_rights !== "true") {
    cleanup();
    return res.status(400).json({ error: "Titolo, categoria, fonte/contesto e dichiarazione originalita sono obbligatori" });
  }
  if (!categories.includes(category)) {
    cleanup();
    return res.status(400).json({ error: "Categoria non valida" });
  }

  const fileHash = await hashFile(videoFile.path);
  const draft = {
    user_id: req.user.id,
    file_url: `/uploads/${path.basename(videoFile.path)}`,
    thumbnail_url: thumbFile ? `/uploads/${path.basename(thumbFile.path)}` : "",
    title,
    description_internal: description_internal || "",
    category,
    source_text,
    source_url: source_url || "",
    fileHash
  };
  const checks = await runContentChecks({ ...draft, fileHash });
  const decision = decideModerationStatus(checks);
  // Creiamo il video in 'pending' mentre il file viene ottimizzato in background:
  // resta fuori dal feed finche la transcodifica non e finita.
  const video = await videoRepository.createVideo({
    ...draft,
    file_hash: fileHash,
    status: "pending",
    rejection_reason: "",
    duration_seconds: Number(duration) || 0
  });
  await storeVideoChecks(video.id, checks);
  await recalculateScore(video.id);

  // Risposta subito: l'upload e percepito come istantaneo.
  res.status(201).json({ video, checks, moderation: decision, processing: true });

  // Ottimizzazione + decisione finale in background (non blocca la risposta).
  finalizeUpload(video.id, videoFile.path, decision).catch((err) => {
    console.error(`Finalizzazione upload fallita per video ${video.id}:`, err.message);
  });
}

async function getVideo(req, res) {
  const video = await videoRepository.findVideoById(req.params.id);
  if (!video) return res.status(404).json({ error: "Video non trovato" });
  return res.json({ video });
}

async function myVideos(req, res) {
  return res.json({ videos: await videoRepository.listVideosByUser(req.user.id) });
}

async function deleteVideo(req, res) {
  const video = await get("SELECT * FROM videos WHERE id = ?", [req.params.id]);
  if (!video) return res.status(404).json({ error: "Video non trovato" });
  if (video.user_id !== req.user.id && req.user.role !== "admin") return res.status(403).json({ error: "Non autorizzato" });
  await videoRepository.deleteVideo(req.params.id);
  return res.status(204).send();
}

async function saveVideo(req, res) {
  await run("INSERT OR IGNORE INTO saves (user_id, video_id) VALUES (?, ?)", [req.user.id, req.params.id]);
  await recalculateScore(req.params.id);
  return res.status(201).json({ saved: true });
}

async function feedback(req, res) {
  const { type } = req.body;
  if (!feedbackTypes.includes(type)) return res.status(400).json({ error: "Feedback non valido" });
  await run("INSERT OR IGNORE INTO feedback (video_id, user_id, type) VALUES (?, ?, ?)", [req.params.id, req.user.id, type]);
  await recalculateScore(req.params.id);
  return res.status(201).json({ type });
}

async function saved(req, res) {
  const videos = await all(
    `SELECT videos.*, users.username
     FROM saves JOIN videos ON videos.id = saves.video_id
     JOIN users ON users.id = videos.user_id
     WHERE saves.user_id = ?
     ORDER BY saves.created_at DESC`,
    [req.user.id]
  );
  return res.json({ videos });
}

module.exports = { deleteVideo, feedback, getVideo, myVideos, saveVideo, saved, uploadVideo };
