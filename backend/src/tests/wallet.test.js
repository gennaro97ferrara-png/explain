const request = require("supertest");
const { createApp } = require("../app");
const { closeDatabase, get, migrate, run, useDatabase } = require("../models/db");

let app;
let supporterToken;
let creatorId;
let videoId;

beforeEach(async () => {
  useDatabase(":memory:");
  await migrate();
  app = createApp();
  const supporter = await request(app).post("/auth/register").send({
    username: "supporter",
    display_name: "Supporter",
    email: "supporter@example.com",
    password: "password123"
  });
  const creator = await request(app).post("/auth/register").send({
    username: "creator",
    display_name: "Creator",
    email: "creator@example.com",
    password: "password123"
  });
  supporterToken = supporter.body.token;
  creatorId = creator.body.user.id;
  const video = await run(
    `INSERT INTO videos (user_id, file_url, title, description_internal, category, source_text, status, file_hash)
     VALUES (?, ?, ?, ?, ?, ?, 'approved', ?)`,
    [creatorId, "/uploads/test.mp4", "Spiego come funziona il supporto", "Un test sul supporto creator", "Economia", "Fonte interna mock", "hash-wallet"]
  );
  videoId = video.id;
  await run(
    `INSERT INTO video_scores (video_id, feed_score, completion_rate, skip_rate, save_rate, clear_feedback_rate, useful_feedback_rate, confused_feedback_rate, source_quality_score, advertising_score)
     VALUES (?, 0.42, 0.7, 0.1, 0.1, 0.4, 0.4, 0, 0.8, 0)`,
    [videoId]
  );
});

afterEach(async () => {
  await closeDatabase();
});

test("wallet mock permette ricarica e micro-supporto con split 90/10", async () => {
  const topUp = await request(app).post("/wallet/top-up").set("Authorization", `Bearer ${supporterToken}`).send({ amount: 1 });
  const support = await request(app).post(`/videos/${videoId}/support`).set("Authorization", `Bearer ${supporterToken}`).send({ amount: 0.01 });
  const creatorBalance = await get("SELECT * FROM creator_balances WHERE user_id = ?", [creatorId]);
  expect(topUp.status).toBe(201);
  expect(support.status).toBe(201);
  expect(support.body.support.platform_fee_amount).toBe(0.001);
  expect(support.body.support.creator_net_amount).toBe(0.009);
  expect(support.body.support.ranking_impact).toBe(false);
  expect(creatorBalance.available_amount).toBe(0.009);
});

test("supporto economico non compra ranking ne visibilita", async () => {
  await request(app).post("/wallet/top-up").set("Authorization", `Bearer ${supporterToken}`).send({ amount: 2 });
  const before = await get("SELECT feed_score FROM video_scores WHERE video_id = ?", [videoId]);
  await request(app).post(`/videos/${videoId}/support`).set("Authorization", `Bearer ${supporterToken}`).send({ amount: 1 });
  const after = await get("SELECT feed_score FROM video_scores WHERE video_id = ?", [videoId]);
  expect(after.feed_score).toBe(before.feed_score);
});

test("payout creator mock sposta saldo disponibile in pending", async () => {
  await request(app).post("/wallet/top-up").set("Authorization", `Bearer ${supporterToken}`).send({ amount: 2 });
  await request(app).post(`/videos/${videoId}/support`).set("Authorization", `Bearer ${supporterToken}`).send({ amount: 1 });
  const creatorLogin = await request(app).post("/auth/login").send({ email: "creator@example.com", password: "password123" });
  const payout = await request(app).post("/wallet/payout").set("Authorization", `Bearer ${creatorLogin.body.token}`).send({ amount: 0.9 });
  const balance = await get("SELECT * FROM creator_balances WHERE user_id = ?", [creatorId]);
  expect(payout.status).toBe(201);
  expect(balance.available_amount).toBe(0);
  expect(balance.pending_amount).toBe(0.9);
});
