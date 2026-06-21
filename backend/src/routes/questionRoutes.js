const express = require("express");
const { answerQuestion } = require("../controllers/questionController");
const { requireAuth } = require("../middleware/auth");

const router = express.Router();
router.post("/:id/answer", requireAuth, answerQuestion);

module.exports = router;
