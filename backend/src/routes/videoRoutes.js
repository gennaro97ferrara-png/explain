const express = require("express");
const { deleteVideo, feedback, getVideo, myVideos, saveVideo, saved, uploadVideo } = require("../controllers/videoController");
const { support } = require("../controllers/walletController");
const { createQuestion, listQuestions } = require("../controllers/questionController");
const { requireAuth } = require("../middleware/auth");
const { upload } = require("../middleware/upload");

const router = express.Router();
router.get("/me", requireAuth, myVideos);
router.get("/saved", requireAuth, saved);
router.post("/upload", requireAuth, upload.fields([{ name: "video", maxCount: 1 }, { name: "thumbnail", maxCount: 1 }]), uploadVideo);
router.get("/:id", getVideo);
router.delete("/:id", requireAuth, deleteVideo);
router.post("/:id/save", requireAuth, saveVideo);
router.post("/:id/support", requireAuth, support);
router.post("/:id/feedback", requireAuth, feedback);
router.get("/:id/questions", listQuestions);
router.post("/:id/questions", requireAuth, createQuestion);

module.exports = router;
