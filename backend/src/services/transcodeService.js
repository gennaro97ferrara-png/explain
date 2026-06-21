const { spawn } = require("child_process");

// ffmpeg-static fornisce il binario via npm (nessuna installazione di sistema).
// Se non e installato, il modulo resta opzionale: l'upload usa il file originale.
let ffmpegPath = null;
try {
  ffmpegPath = require("ffmpeg-static");
} catch {
  ffmpegPath = null;
}

const MAX_WIDTH = 1080;
const TIMEOUT_MS = 5 * 60 * 1000;

function hasFfmpeg() {
  return Boolean(ffmpegPath);
}

// Transcodifica verso un MP4 web-ottimizzato:
// - scale: riduce a max 1080px di larghezza, mantiene l'aspetto (altezza pari)
// - H.264 main + yuv420p: compatibilita totale iOS/Android
// - +faststart: sposta il moov atom all'inizio -> la riproduzione parte subito
function transcodeToWebMp4(inputPath, outputPath) {
  return new Promise((resolve, reject) => {
    if (!ffmpegPath) return reject(new Error("ffmpeg-static non disponibile"));

    const args = [
      "-y",
      "-i", inputPath,
      "-vf", `scale='min(${MAX_WIDTH},iw)':-2`,
      "-c:v", "libx264",
      "-preset", "veryfast",
      "-crf", "24",
      "-profile:v", "main",
      "-pix_fmt", "yuv420p",
      "-c:a", "aac",
      "-b:a", "128k",
      "-movflags", "+faststart",
      outputPath,
    ];

    const proc = spawn(ffmpegPath, args, { stdio: "ignore" });
    const timer = setTimeout(() => {
      proc.kill("SIGKILL");
      reject(new Error("ffmpeg timeout"));
    }, TIMEOUT_MS);

    proc.on("error", (err) => {
      clearTimeout(timer);
      reject(err);
    });
    proc.on("close", (code) => {
      clearTimeout(timer);
      if (code === 0) resolve(outputPath);
      else reject(new Error(`ffmpeg uscito con codice ${code}`));
    });
  });
}

module.exports = { hasFfmpeg, transcodeToWebMp4 };
