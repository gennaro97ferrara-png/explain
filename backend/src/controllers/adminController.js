const { all, get } = require("../models/db");
const { listAllPayouts, listAllTransactions } = require("../services/walletService");
const videoRepository = require("../services/videoRepository");

async function videos(req, res) {
  return res.json({ videos: await videoRepository.listAdminVideos(req.query.status) });
}

async function videoDetail(req, res) {
  const video = await videoRepository.findVideoById(req.params.id);
  if (!video) return res.status(404).json({ error: "Video non trovato" });
  const checks = await all("SELECT * FROM video_checks WHERE video_id = ? ORDER BY created_at DESC", [req.params.id]);
  return res.json({ video, checks });
}

async function approve(req, res) {
  return res.json({ video: await videoRepository.updateVideoStatus(req.params.id, "approved") });
}

async function reject(req, res) {
  return res.json({ video: await videoRepository.updateVideoStatus(req.params.id, "rejected", req.body.reason || "Rifiutato da moderazione") });
}

async function users(_req, res) {
  return res.json({ users: await all("SELECT id, username, display_name, role, reputation_score, created_at FROM users ORDER BY created_at DESC") });
}

async function reports(_req, res) {
  const weak = await get("SELECT COUNT(*) as count FROM feedback WHERE type IN ('weak_source', 'off_topic', 'not_explaining')", []);
  const support = await get("SELECT COALESCE(SUM(platform_fee_amount), 0) as platform_fees, COALESCE(SUM(creator_net_amount), 0) as creator_net FROM wallet_transactions WHERE type = 'support_sent'", []);
  return res.json({
    reports: [
      { type: "quality_flags", count: weak.count, status: "mock" },
      { type: "creator_support_net", count: support.creator_net, status: "mock" },
      { type: "platform_fee_10_percent", count: support.platform_fees, status: "mock" }
    ]
  });
}

async function transactions(_req, res) {
  return res.json({ transactions: await listAllTransactions() });
}

async function payouts(_req, res) {
  return res.json({ payouts: await listAllPayouts() });
}

module.exports = { approve, payouts, reject, reports, transactions, users, videoDetail, videos };
