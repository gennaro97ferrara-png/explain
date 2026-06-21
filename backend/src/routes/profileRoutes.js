const express = require("express");
const { getProfile, userVideos } = require("../controllers/profileController");

const router = express.Router();
router.get("/:username", getProfile);
router.get("/:username/videos", userVideos);

module.exports = router;
