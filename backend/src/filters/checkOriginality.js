async function checkOriginality(content, repository) {
  const existing = await repository.findVideoByHash(content.fileHash);
  if (existing && existing.id !== content.videoId) {
    return {
      originality_status: "fail",
      originality_score: 0,
      detected_matches: [{ video_id: existing.id, title: existing.title }],
      reason: "File duplicato: questo video e gia stato caricato."
    };
  }

  return {
    originality_status: "pass",
    originality_score: 1,
    detected_matches: [],
    reason: "Hash non presente tra i video caricati."
  };
}

module.exports = { checkOriginality };
