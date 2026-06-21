const { all, get, run } = require("../models/db");

const MIN_SUPPORT_AMOUNT = 0.01;
const PLATFORM_FEE_RATE = 0.1;
const CREATOR_SHARE_RATE = 0.9;
const CURRENCY = "EUR";

function roundMoney(value) {
  return Math.round(Number(value) * 10000) / 10000;
}

function parseAmount(value) {
  const amount = Number(value);
  if (!Number.isFinite(amount)) return null;
  return roundMoney(amount);
}

async function ensureWallet(userId) {
  await run("INSERT OR IGNORE INTO wallets (user_id, balance_amount, currency) VALUES (?, 0, ?)", [userId, CURRENCY]);
  return get("SELECT * FROM wallets WHERE user_id = ?", [userId]);
}

async function ensureCreatorBalance(userId) {
  await run(
    "INSERT OR IGNORE INTO creator_balances (user_id, available_amount, pending_amount, lifetime_earned_amount, currency) VALUES (?, 0, 0, 0, ?)",
    [userId, CURRENCY]
  );
  return get("SELECT * FROM creator_balances WHERE user_id = ?", [userId]);
}

async function topUpWallet(userId, amountInput) {
  const amount = parseAmount(amountInput);
  if (!amount || amount < MIN_SUPPORT_AMOUNT) {
    const error = new Error("Importo ricarica non valido.");
    error.status = 400;
    throw error;
  }
  await ensureWallet(userId);
  await run("UPDATE wallets SET balance_amount = balance_amount + ?, updated_at = CURRENT_TIMESTAMP WHERE user_id = ?", [amount, userId]);
  await run(
    `INSERT INTO wallet_transactions
      (user_id, type, gross_amount, currency, status)
     VALUES (?, 'top_up', ?, ?, 'completed')`,
    [userId, amount, CURRENCY]
  );
  return ensureWallet(userId);
}

async function supportVideo(userId, videoId, amountInput) {
  const amount = parseAmount(amountInput);
  if (!amount || amount < MIN_SUPPORT_AMOUNT) {
    const error = new Error("Il supporto minimo e 0,01 EUR.");
    error.status = 400;
    throw error;
  }

  const video = await get("SELECT id, user_id, title, status FROM videos WHERE id = ?", [videoId]);
  if (!video || video.status !== "approved") {
    const error = new Error("Puoi supportare solo video approvati.");
    error.status = 404;
    throw error;
  }
  if (video.user_id === userId) {
    const error = new Error("Non puoi supportare economicamente un tuo video.");
    error.status = 400;
    throw error;
  }

  const wallet = await ensureWallet(userId);
  if (wallet.balance_amount < amount) {
    const error = new Error("Saldo wallet insufficiente.");
    error.status = 400;
    throw error;
  }

  const platformFee = roundMoney(amount * PLATFORM_FEE_RATE);
  const creatorNet = roundMoney(amount * CREATOR_SHARE_RATE);
  const providerFee = 0;
  const storeFee = 0;

  await ensureCreatorBalance(video.user_id);
  await run("UPDATE wallets SET balance_amount = balance_amount - ?, updated_at = CURRENT_TIMESTAMP WHERE user_id = ?", [amount, userId]);
  await run(
    `UPDATE creator_balances
     SET available_amount = available_amount + ?,
         lifetime_earned_amount = lifetime_earned_amount + ?,
         updated_at = CURRENT_TIMESTAMP
     WHERE user_id = ?`,
    [creatorNet, creatorNet, video.user_id]
  );
  await run(
    `INSERT INTO wallet_transactions
      (user_id, video_id, creator_id, type, gross_amount, platform_fee_amount, creator_net_amount, payment_provider_fee_amount, store_fee_amount, currency, status)
     VALUES (?, ?, ?, 'support_sent', ?, ?, ?, ?, ?, ?, 'completed')`,
    [userId, video.id, video.user_id, amount, platformFee, creatorNet, providerFee, storeFee, CURRENCY]
  );
  await run(
    `INSERT INTO wallet_transactions
      (user_id, video_id, creator_id, type, gross_amount, platform_fee_amount, creator_net_amount, payment_provider_fee_amount, store_fee_amount, currency, status)
     VALUES (?, ?, ?, 'support_received', ?, ?, ?, ?, ?, ?, 'completed')`,
    [video.user_id, video.id, video.user_id, amount, platformFee, creatorNet, providerFee, storeFee, CURRENCY]
  );
  await run(
    `INSERT INTO wallet_transactions
      (user_id, video_id, creator_id, type, gross_amount, platform_fee_amount, creator_net_amount, payment_provider_fee_amount, store_fee_amount, currency, status)
     VALUES (?, ?, ?, 'platform_fee', ?, ?, 0, ?, ?, ?, 'completed')`,
    [userId, video.id, video.user_id, amount, platformFee, providerFee, storeFee, CURRENCY]
  );

  return {
    video,
    amount,
    platform_fee_amount: platformFee,
    creator_net_amount: creatorNet,
    payment_provider_fee_amount: providerFee,
    store_fee_amount: storeFee,
    currency: CURRENCY,
    ranking_impact: false,
    visibility_impact: false,
    unlocks_content: false
  };
}

async function getWalletStatus(userId) {
  const wallet = await ensureWallet(userId);
  const creatorBalance = await ensureCreatorBalance(userId);
  const transactions = await all(
    `SELECT wallet_transactions.*, videos.title as video_title
     FROM wallet_transactions
     LEFT JOIN videos ON videos.id = wallet_transactions.video_id
     WHERE wallet_transactions.user_id = ?
     ORDER BY wallet_transactions.created_at DESC
     LIMIT 50`,
    [userId]
  );
  return { wallet, creator_balance: creatorBalance, transactions };
}

async function requestPayout(userId, amountInput) {
  const amount = parseAmount(amountInput);
  const creatorBalance = await ensureCreatorBalance(userId);
  if (!amount || amount < MIN_SUPPORT_AMOUNT) {
    const error = new Error("Importo payout non valido.");
    error.status = 400;
    throw error;
  }
  if (creatorBalance.available_amount < amount) {
    const error = new Error("Saldo creator insufficiente.");
    error.status = 400;
    throw error;
  }
  await run(
    `UPDATE creator_balances
     SET available_amount = available_amount - ?,
         pending_amount = pending_amount + ?,
         updated_at = CURRENT_TIMESTAMP
     WHERE user_id = ?`,
    [amount, amount, userId]
  );
  const payout = await run(
    "INSERT INTO creator_payouts (user_id, amount, currency, status, provider) VALUES (?, ?, ?, 'pending', 'mock')",
    [userId, amount, CURRENCY]
  );
  await run(
    `INSERT INTO wallet_transactions
      (user_id, type, gross_amount, creator_net_amount, currency, status)
     VALUES (?, 'payout', ?, ?, ?, 'pending')`,
    [userId, amount, amount, CURRENCY]
  );
  return get("SELECT * FROM creator_payouts WHERE id = ?", [payout.id]);
}

async function listPayouts(userId) {
  return all("SELECT * FROM creator_payouts WHERE user_id = ? ORDER BY created_at DESC", [userId]);
}

async function listAllTransactions() {
  return all(
    `SELECT wallet_transactions.*, users.username, videos.title as video_title
     FROM wallet_transactions
     JOIN users ON users.id = wallet_transactions.user_id
     LEFT JOIN videos ON videos.id = wallet_transactions.video_id
     ORDER BY wallet_transactions.created_at DESC`
  );
}

async function listAllPayouts() {
  return all(
    `SELECT creator_payouts.*, users.username
     FROM creator_payouts JOIN users ON users.id = creator_payouts.user_id
     ORDER BY creator_payouts.created_at DESC`
  );
}

module.exports = {
  CREATOR_SHARE_RATE,
  MIN_SUPPORT_AMOUNT,
  PLATFORM_FEE_RATE,
  getWalletStatus,
  listAllPayouts,
  listAllTransactions,
  listPayouts,
  requestPayout,
  supportVideo,
  topUpWallet
};
