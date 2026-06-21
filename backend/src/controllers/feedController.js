const { getFeed } = require("../services/feedService");

async function feed(_req, res) {
  return res.json({ videos: await getFeed() });
}

module.exports = { feed };
