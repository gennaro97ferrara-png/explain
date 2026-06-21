const express = require("express");
const { approve, payouts, reject, reports, transactions, users, videoDetail, videos } = require("../controllers/adminController");
const { requireAdmin, requireAuth } = require("../middleware/auth");

const router = express.Router();
router.use(requireAuth, requireAdmin);
router.get("/videos", videos);
router.get("/videos/:id", videoDetail);
router.post("/videos/:id/approve", approve);
router.post("/videos/:id/reject", reject);
router.delete("/videos/:id", async (req, res) => {
  const repo = require("../services/videoRepository");
  await repo.deleteVideo(req.params.id);
  res.status(204).send();
});
router.get("/users", users);
router.get("/reports", reports);
router.get("/transactions", transactions);
router.get("/payouts", payouts);

module.exports = router;
