const express = require("express");
const { feed } = require("../controllers/feedController");

const router = express.Router();
router.get("/", feed);

module.exports = router;
