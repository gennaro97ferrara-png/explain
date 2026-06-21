const { checkAdvertising } = require("../filters/checkAdvertising");
const { checkExplanationQuality } = require("../filters/checkExplanationQuality");
const { checkOriginality } = require("../filters/checkOriginality");
const { checkSafety } = require("../filters/checkSafety");
const { checkSourceQuality } = require("../filters/checkSourceQuality");
const { run } = require("../models/db");
const videoRepository = require("./videoRepository");

async function runContentChecks(content) {
  const originality = await checkOriginality(content, videoRepository);
  const explanation = checkExplanationQuality(content);
  const safety = checkSafety(content);
  const advertising = checkAdvertising(content);
  const source = checkSourceQuality(content);

  return { originality, explanation, safety, advertising, source };
}

function decideModerationStatus(checks) {
  const statuses = [
    checks.originality.originality_status,
    checks.explanation.explanation_status,
    checks.safety.safety_status,
    checks.advertising.advertising_status,
    checks.source.source_status
  ];

  if (statuses.includes("fail")) {
    return { status: "rejected", reason: "Uno o piu controlli automatici sono falliti." };
  }
  if (statuses.includes("review")) {
    return { status: "pending", reason: "Contenuto in revisione manuale." };
  }
  return { status: "approved", reason: "" };
}

async function storeVideoChecks(videoId, checks) {
  await run(
    `INSERT INTO video_checks
      (video_id, originality_status, originality_json, explanation_status, explanation_json, safety_status, safety_json, advertising_status, advertising_json, source_status, source_json)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      videoId,
      checks.originality.originality_status,
      JSON.stringify(checks.originality),
      checks.explanation.explanation_status,
      JSON.stringify(checks.explanation),
      checks.safety.safety_status,
      JSON.stringify(checks.safety),
      checks.advertising.advertising_status,
      JSON.stringify(checks.advertising),
      checks.source.source_status,
      JSON.stringify(checks.source)
    ]
  );
}

module.exports = { decideModerationStatus, runContentChecks, storeVideoChecks };
