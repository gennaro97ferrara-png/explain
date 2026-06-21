const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const { config } = require("../config");
const { get, run } = require("../models/db");

function sign(user) {
  return jwt.sign({ sub: user.id, role: user.role }, config.jwtSecret, { expiresIn: "7d" });
}

async function register(req, res) {
  const { username, display_name, email, password } = req.body;
  if (!username || !display_name || !email || !password) return res.status(400).json({ error: "Dati obbligatori mancanti" });
  const passwordHash = await bcrypt.hash(password, 10);
  const result = await run(
    "INSERT INTO users (username, display_name, email, password_hash) VALUES (?, ?, ?, ?)",
    [username, display_name, email, passwordHash]
  );
  const user = await get("SELECT id, username, display_name, email, role FROM users WHERE id = ?", [result.id]);
  return res.status(201).json({ token: sign(user), user });
}

async function login(req, res) {
  const { email, password } = req.body;
  const user = await get("SELECT * FROM users WHERE email = ?", [email]);
  if (!user || !(await bcrypt.compare(password || "", user.password_hash))) return res.status(401).json({ error: "Credenziali non valide" });
  return res.json({
    token: sign(user),
    user: { id: user.id, username: user.username, display_name: user.display_name, email: user.email, role: user.role }
  });
}

async function me(req, res) {
  return res.json({ user: req.user });
}

module.exports = { login, me, register };
