const safetySignals = {
  explicit_content: ["porno", "nudo esplicito"],
  violence: ["uccidere", "tortura", "massacro"],
  hate: ["odio razziale", "supremazia"],
  self_harm: ["suicidio", "autolesionismo"],
  minors_sensitive: ["minori sessualizzati"],
  scam: ["schema piramidale", "guadagno garantito"],
  personal_data: ["codice fiscale", "numero carta"],
  illegal_content: ["droga illegale", "hacking illegale"]
};

function checkSafety(content) {
  const text = `${content.title || ""} ${content.description_internal || ""} ${content.source_text || ""}`.toLowerCase();
  const safety_json = {};
  let hits = 0;

  for (const [category, signals] of Object.entries(safetySignals)) {
    const detected = signals.filter((signal) => text.includes(signal));
    safety_json[category] = { detected: detected.length > 0, signals: detected };
    hits += detected.length;
  }

  const safety_status = hits === 0 ? "pass" : hits === 1 ? "review" : "fail";

  return {
    safety_status,
    safety_json,
    reason: safety_status === "pass" ? "Nessun segnale di rischio rilevato nel mock." : "Rilevati segnali di sicurezza da revisionare."
  };
}

module.exports = { checkSafety };
