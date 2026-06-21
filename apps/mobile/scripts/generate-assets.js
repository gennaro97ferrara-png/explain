/*
 * Genera gli asset di branding di Explain (icona, adaptive icon, splash, favicon)
 * a partire da un marchio SVG vettoriale, cosi sono ricostruibili e versionabili.
 *
 *   node scripts/generate-assets.js
 *
 * Richiede "sharp" (solo in fase di generazione, non a runtime).
 */
const fs = require("fs");
const path = require("path");
const sharp = require("sharp");

const OUT = path.join(__dirname, "..", "assets");
const GOLD_TOP = "#FFD66B";
const GOLD = "#F6C445";
const GOLD_DEEP = "#E9A52E";
const DARK = "#0A0C10";

// Marchio Explain: una "card video" dorata con triangolo play in negativo.
// size = lato del canvas; card = frazione del canvas occupata dal marchio;
// bg = true per sfondo scuro pieno (icona iOS), false per trasparente (adaptive/splash).
function mark({ size = 1024, card = 0.42, bg = true } = {}) {
  const c = Math.round(size * card);
  const x0 = Math.round((size - c) / 2);
  const y0 = Math.round((size - c) / 2);
  const r = Math.round(c * 0.26);

  // Triangolo play centrato otticamente nella card.
  const tx0 = x0 + c * 0.34;
  const tx1 = x0 + c * 0.74;
  const ty0 = y0 + c * 0.28;
  const ty1 = y0 + c * 0.72;
  const tyc = y0 + c / 2;

  const background = bg
    ? `<rect width="${size}" height="${size}" fill="url(#bgGrad)"/>
       <circle cx="${size * 0.32}" cy="${size * 0.26}" r="${size * 0.5}" fill="url(#glow)"/>`
    : "";

  return Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 ${size} ${size}">
  <defs>
    <linearGradient id="bgGrad" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#12161D"/>
      <stop offset="1" stop-color="${DARK}"/>
    </linearGradient>
    <radialGradient id="glow" cx="0.5" cy="0.5" r="0.5">
      <stop offset="0" stop-color="${GOLD}" stop-opacity="0.18"/>
      <stop offset="1" stop-color="${GOLD}" stop-opacity="0"/>
    </radialGradient>
    <linearGradient id="gold" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="${GOLD_TOP}"/>
      <stop offset="0.55" stop-color="${GOLD}"/>
      <stop offset="1" stop-color="${GOLD_DEEP}"/>
    </linearGradient>
  </defs>
  ${background}
  <rect x="${x0}" y="${y0}" width="${c}" height="${c}" rx="${r}" ry="${r}" fill="url(#gold)"/>
  <polygon points="${tx0},${ty0} ${tx0},${ty1} ${tx1},${tyc}" fill="${DARK}"/>
</svg>`);
}

async function main() {
  fs.mkdirSync(OUT, { recursive: true });
  const jobs = [
    { name: "icon.png", svg: mark({ size: 1024, card: 0.46, bg: true }), size: 1024 },
    { name: "adaptive-icon.png", svg: mark({ size: 1024, card: 0.6, bg: false }), size: 1024 },
    { name: "splash-icon.png", svg: mark({ size: 1024, card: 0.42, bg: false }), size: 1024 },
    { name: "favicon.png", svg: mark({ size: 256, card: 0.7, bg: true }), size: 48 },
  ];
  for (const job of jobs) {
    await sharp(job.svg).resize(job.size, job.size).png().toFile(path.join(OUT, job.name));
    console.log("ok", job.name);
  }
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
