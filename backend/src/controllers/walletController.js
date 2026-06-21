const {
  getWalletStatus,
  listPayouts,
  requestPayout,
  supportVideo,
  topUpWallet
} = require("../services/walletService");

function handleWalletError(error, res) {
  return res.status(error.status || 500).json({ error: error.message || "Errore wallet" });
}

async function wallet(req, res) {
  try {
    return res.json(await getWalletStatus(req.user.id));
  } catch (error) {
    return handleWalletError(error, res);
  }
}

async function topUp(req, res) {
  try {
    return res.status(201).json({ wallet: await topUpWallet(req.user.id, req.body.amount) });
  } catch (error) {
    return handleWalletError(error, res);
  }
}

async function support(req, res) {
  try {
    return res.status(201).json({ support: await supportVideo(req.user.id, req.params.id, req.body.amount) });
  } catch (error) {
    return handleWalletError(error, res);
  }
}

async function payout(req, res) {
  try {
    return res.status(201).json({ payout: await requestPayout(req.user.id, req.body.amount) });
  } catch (error) {
    return handleWalletError(error, res);
  }
}

async function payouts(req, res) {
  try {
    return res.json({ payouts: await listPayouts(req.user.id) });
  } catch (error) {
    return handleWalletError(error, res);
  }
}

module.exports = { payout, payouts, support, topUp, wallet };
