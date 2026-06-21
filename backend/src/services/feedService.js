const { all, get, run } = require("../models/db");

function computeFeedScore(metrics) {
  return (
    metrics.completion_rate * 0.3 +
    metrics.save_rate * 0.2 +
    metrics.clear_feedback_rate * 0.2 +
    metrics.useful_feedback_rate * 0.15 +
    metrics.source_quality_score * 0.1 -
    metrics.skip_rate * 0.2 -
    metrics.confused_feedback_rate * 0.2 -
    metrics.advertising_score * 0.3
  );
}

async function upsertScore(videoId, metrics) {
  const feedScore = computeFeedScore(metrics);
  await run(
    `INSERT INTO video_scores
      (video_id, feed_score, completion_rate, skip_rate, save_rate, clear_feedback_rate, useful_feedback_rate, confused_feedback_rate, source_quality_score, advertising_score)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
     ON CONFLICT(video_id) DO UPDATE SET
      feed_score = excluded.feed_score,
      completion_rate = excluded.completion_rate,
      skip_rate = excluded.skip_rate,
      save_rate = excluded.save_rate,
      clear_feedback_rate = excluded.clear_feedback_rate,
      useful_feedback_rate = excluded.useful_feedback_rate,
      confused_feedback_rate = excluded.confused_feedback_rate,
      source_quality_score = excluded.source_quality_score,
      advertising_score = excluded.advertising_score,
      updated_at = CURRENT_TIMESTAMP`,
    [
      videoId,
      feedScore,
      metrics.completion_rate,
      metrics.skip_rate,
      metrics.save_rate,
      metrics.clear_feedback_rate,
      metrics.useful_feedback_rate,
      metrics.confused_feedback_rate,
      metrics.source_quality_score,
      metrics.advertising_score
    ]
  );
  return feedScore;
}

async function recalculateScore(videoId) {
  const feedback = await all("SELECT type, COUNT(*) as count FROM feedback WHERE video_id = ? GROUP BY type", [videoId]);
  const saves = await get("SELECT COUNT(*) as count FROM saves WHERE video_id = ?", [videoId]);
  const checks = await get("SELECT source_json, advertising_json FROM video_checks WHERE video_id = ? ORDER BY created_at DESC LIMIT 1", [videoId]);
  const totalFeedback = feedback.reduce((sum, item) => sum + item.count, 0) || 1;
  const byType = Object.fromEntries(feedback.map((item) => [item.type, item.count]));
  const source = checks ? JSON.parse(checks.source_json) : { source_quality_score: 0.5 };
  const advertising = checks ? JSON.parse(checks.advertising_json) : { advertising_score: 0 };

  return upsertScore(videoId, {
    completion_rate: 0.74,
    skip_rate: 0.16,
    save_rate: Math.min(1, (saves?.count || 0) / 20),
    clear_feedback_rate: (byType.clear || 0) / totalFeedback,
    useful_feedback_rate: (byType.useful || 0) / totalFeedback,
    confused_feedback_rate: (byType.confused || 0) / totalFeedback,
    source_quality_score: source.source_quality_score || 0,
    advertising_score: advertising.advertising_score || 0
  });
}

async function getFeed() {
  return all(
    `SELECT videos.*, users.username, users.display_name, COALESCE(video_scores.feed_score, 0) as feed_score
     FROM videos
     JOIN users ON users.id = videos.user_id
     LEFT JOIN video_scores ON video_scores.video_id = videos.id
     WHERE videos.status = 'approved'
     ORDER BY
       COALESCE(video_scores.feed_score, 0) DESC,
       videos.created_at DESC`
  );
}

module.exports = { computeFeedScore, getFeed, recalculateScore, upsertScore };
