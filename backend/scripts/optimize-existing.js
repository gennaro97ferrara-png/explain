// Backfill una tantum: ottimizza i video gia caricati prima della pipeline
// (faststart + downscale ≤1080px). Aggiorna file_url e rimuove l'originale.
const fs = require("fs");
const path = require("path");
const sqlite3 = require("sqlite3").verbose();
const { hasFfmpeg, transcodeToWebMp4 } = require("../src/services/transcodeService");

const DB = path.join(__dirname, "..", "explain.sqlite");
const UP = path.join(__dirname, "..", "uploads");

const all = (db, sql, p = []) => new Promise((res, rej) => db.all(sql, p, (e, r) => (e ? rej(e) : res(r))));
const run = (db, sql, p = []) => new Promise((res, rej) => db.run(sql, p, function cb(e) { return e ? rej(e) : res(this); }));

(async () => {
  if (!hasFfmpeg()) {
    console.error("ffmpeg-static non disponibile");
    process.exit(1);
  }
  const db = new sqlite3.Database(DB);
  await run(db, "PRAGMA busy_timeout = 8000");
  const rows = await all(db, "SELECT id, file_url FROM videos WHERE file_url LIKE '/uploads/%' AND file_url NOT LIKE '%-opt.mp4'");
  console.log(`Da ottimizzare: ${rows.length}`);

  for (const v of rows) {
    const input = path.join(UP, path.basename(v.file_url));
    if (!fs.existsSync(input)) {
      console.log(`#${v.id} file mancante, salto`);
      continue;
    }
    const out = path.join(UP, path.basename(v.file_url).replace(/\.[^.]+$/, "") + "-opt.mp4");
    const before = fs.statSync(input).size;
    process.stdout.write(`#${v.id}  ${(before / 1048576).toFixed(1)}MB -> `);
    try {
      await transcodeToWebMp4(input, out);
      const after = fs.statSync(out).size;
      await run(db, "UPDATE videos SET file_url = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?", [`/uploads/${path.basename(out)}`, v.id]);
      try { fs.unlinkSync(input); } catch { /* forse in uso dal backend: lo si pulisce dopo */ }
      console.log(`${(after / 1048576).toFixed(1)}MB  OK`);
    } catch (e) {
      console.log(`FALLITO (${e.message})`);
    }
  }
  db.close();
  console.log("Fatto.");
})();
