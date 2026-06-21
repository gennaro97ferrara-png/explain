const { get, run } = require("../models/db");

async function subscribe(req, res) {
  const plan = req.body.plan || "premium";
  await run(
    `INSERT INTO subscriptions (user_id, plan, status, provider)
     VALUES (?, ?, 'active', 'mock')
     ON CONFLICT(id) DO NOTHING`,
    [req.user.id, plan]
  );
  return res.status(201).json({ plan, status: "active", provider: "mock" });
}

async function status(req, res) {
  const subscription = await get("SELECT * FROM subscriptions WHERE user_id = ? ORDER BY created_at DESC LIMIT 1", [req.user.id]);
  const rewards = await get("SELECT COALESCE(SUM(amount), 0) as balance FROM creator_rewards WHERE user_id = ? AND status = 'pending'", [req.user.id]);
  const creatorBalance = await get("SELECT * FROM creator_balances WHERE user_id = ?", [req.user.id]);
  return res.json({
    subscription: subscription || { plan: "free", status: "active", provider: "mock" },
    creator_balance: creatorBalance || { amount: rewards.balance, available_amount: 0, pending_amount: 0, lifetime_earned_amount: rewards.balance, currency: "EUR", provider: "mock" },
    premium_features: ["salvataggi illimitati", "raccolte personali", "modalita studio", "trascrizioni", "riassunti"]
  });
}

module.exports = { status, subscribe };
