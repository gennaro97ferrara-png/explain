const advertisingSignals = [
  "sponsor",
  "sponsorizzato",
  "codice sconto",
  "coupon",
  "affiliate",
  "compra",
  "acquista",
  "link in bio",
  "seguimi",
  "iscriviti",
  "contattami",
  "prenota una call",
  "corso",
  "community",
  "consulenza",
  "servizi"
];

function checkAdvertising(content) {
  const text = `${content.title || ""} ${content.description_internal || ""} ${content.source_text || ""} ${content.source_url || ""}`.toLowerCase();
  const detected_signals = advertisingSignals.filter((signal) => text.includes(signal));
  const advertising_score = Math.min(1, detected_signals.length * 0.25);
  const advertising_status = advertising_score >= 0.5 ? "fail" : advertising_score > 0 ? "review" : "pass";

  return {
    advertising_status,
    advertising_score,
    detected_signals,
    reason:
      advertising_status === "pass"
        ? "Nessun segnale promozionale rilevato."
        : "Il contenuto contiene possibili call to action o segnali commerciali."
  };
}

module.exports = { checkAdvertising };
