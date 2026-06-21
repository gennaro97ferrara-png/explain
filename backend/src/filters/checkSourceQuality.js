function checkSourceQuality(content) {
  const sourceText = String(content.source_text || "").trim();
  const sourceUrl = String(content.source_url || "").trim();
  const detected = [];
  let score = 0;

  if (/^https?:\/\//i.test(sourceUrl)) {
    detected.push("external_link");
    score += 0.45;
  }
  if (sourceText.length >= 25) {
    detected.push("context_explanation");
    score += 0.3;
  }
  if (/(paper|studio|dati|istat|who|oms|documento|libro|articolo|esperimento|sentenza|fonte)/i.test(sourceText)) {
    detected.push("source_type_declared");
    score += 0.25;
  }

  score = Math.max(0, Math.min(1, score));
  const source_status = score >= 0.55 ? "pass" : score > 0 ? "review" : "fail";

  return {
    source_status,
    source_quality_score: score,
    detected_signals: detected,
    reason: source_status === "pass" ? "Fonte o contesto sufficienti per l'MVP." : "Serve una fonte o un contesto piu chiaro."
  };
}

module.exports = { checkSourceQuality };
