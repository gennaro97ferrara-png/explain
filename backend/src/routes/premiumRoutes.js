const express = require("express");
const { status, subscribe } = require("../controllers/premiumController");
const { requireAuth } = require("../middleware/auth");

const router = express.Router();
router.post("/subscribe", requireAuth, subscribe);
router.get("/status", requireAuth, status);

module.exports = router;
