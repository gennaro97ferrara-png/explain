const express = require("express");
const { payout, payouts, topUp, wallet } = require("../controllers/walletController");
const { requireAuth } = require("../middleware/auth");

const router = express.Router();
router.use(requireAuth);
router.get("/", wallet);
router.post("/top-up", topUp);
router.post("/payout", payout);
router.get("/payouts", payouts);

module.exports = router;
