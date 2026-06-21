const request = require("supertest");
const { createApp } = require("../app");
const { closeDatabase, migrate, run, useDatabase } = require("../models/db");

let app;
let token;
let videoId;

beforeEach(async () => {
  useDatabase(":memory:");
  await migrate();
  app = createApp();
  const res = await request(app).post("/auth/register").send({
    username: "tester",
    display_name: "Tester",
    email: "tester@example.com",
    password: "password123"
  });
  token = res.body.token;
  const video = await run(
    `INSERT INTO videos (user_id, file_url, title, description_internal, category, source_text, status, file_hash)
     VALUES (?, ?, ?, ?, ?, ?, 'approved', ?)`,
    [res.body.user.id, "/uploads/test.mp4", "Spiego cos'e un test", "Descrizione interna chiara per il test", "Tecnologia", "Fonte tecnica documentata", "hash-test"]
  );
  videoId = video.id;
});

afterEach(async () => {
  await closeDatabase();
});

test("creazione richiesta Spiegatemi", async () => {
  const res = await request(app)
    .post("/requests")
    .set("Authorization", `Bearer ${token}`)
    .send({ title: "Spiegatemi cos'e il debito pubblico", description: "Vorrei un esempio semplice", category: "Economia" });
  expect(res.status).toBe(201);
  expect(res.body.request.vote_count).toBe(0);
});

test("domanda sotto video senza commenti liberi", async () => {
  const invalid = await request(app).post(`/videos/${videoId}/questions`).set("Authorization", `Bearer ${token}`).send({ question: "bel video" });
  expect(invalid.status).toBe(400);
});

test("feedback qualita accetta Chiaro Utile Confuso senza like classici", async () => {
  const valid = await request(app).post(`/videos/${videoId}/feedback`).set("Authorization", `Bearer ${token}`).send({ type: "clear" });
  const like = await request(app).post(`/videos/${videoId}/feedback`).set("Authorization", `Bearer ${token}`).send({ type: "like" });
  expect(valid.status).toBe(201);
  expect(like.status).toBe(400);
});
