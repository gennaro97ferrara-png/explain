const vagueSignals = ["ciao", "giornata", "vlog", "random", "reaction", "trend", "sfogo"];
const promoSignals = ["seguimi", "iscriviti", "compra", "corso", "community", "link in bio"];

function checkExplanationQuality(content) {
  const title = String(content.title || "").trim();
  const description = String(content.description_internal || content.description || "").trim();
  const joined = `${title} ${description}`.toLowerCase();
  const detected_signals = [];
  let score = 0.45;

  if (title.toLowerCase().startsWith("spiego")) {
    detected_signals.push("title_starts_with_spiego");
    score += 0.3;
  }

  if (title.length >= 18) {
    detected_signals.push("specific_title");
    score += 0.1;
  }

  if (description.length >= 30) {
    detected_signals.push("has_context_description");
    score += 0.1;
  }

  for (const signal of vagueSignals) {
    if (joined.includes(signal)) {
      detected_signals.push(`vague:${signal}`);
      score -= 0.2;
    }
  }

  for (const signal of promoSignals) {
    if (joined.includes(signal)) {
      detected_signals.push(`promotional:${signal}`);
      score -= 0.25;
    }
  }

  score = Math.max(0, Math.min(1, score));
  const explanation_status = score >= 0.7 ? "pass" : score >= 0.35 ? "review" : "fail";

  return {
    explanation_status,
    explanation_score: score,
    detected_signals,
    reason:
      explanation_status === "pass"
        ? "Il contenuto ha una tesi esplicativa riconoscibile."
        : "Titolo o descrizione non dimostrano abbastanza chiaramente che il video spiega qualcosa."
  };
}

module.exports = { checkExplanationQuality };
