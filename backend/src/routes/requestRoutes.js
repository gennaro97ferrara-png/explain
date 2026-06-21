const express = require("express");
const { answerRequestWithVideo, createRequest, listRequests, voteRequest } = require("../controllers/requestController");
const { requireAuth } = require("../middleware/auth");

const router = express.Router();
router.get("/", listRequests);
router.post("/", requireAuth, createRequest);
router.post("/:id/vote", requireAuth, voteRequest);
router.post("/:id/answer-video", requireAuth, answerRequestWithVideo);

module.exports = router;
