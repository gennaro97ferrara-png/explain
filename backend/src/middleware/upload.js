const fs = require("fs");
const multer = require("multer");
const path = require("path");
const { v4: uuid } = require("uuid");
const { config } = require("../config");

fs.mkdirSync(config.uploadDir, { recursive: true });

const storage = multer.diskStorage({
  destination: config.uploadDir,
  filename: (_req, file, cb) => {
    const extension = path.extname(file.originalname || ".mp4") || ".mp4";
    cb(null, `${uuid()}${extension}`);
  }
});

const upload = multer({
  storage,
  limits: { fileSize: 200 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    if (file.fieldname === "thumbnail") {
      if (!file.mimetype.startsWith("image/")) return cb(new Error("Thumbnail non valida."));
      return cb(null, true);
    }
    if (!file.mimetype.startsWith("video/")) return cb(new Error("Sono ammessi solo video verticali."));
    return cb(null, true);
  }
});

module.exports = { upload };
