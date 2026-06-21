const jwt = require("jsonwebtoken");
const { config } = require("../config");
const { get } = require("../models/db");

async function requireAuth(req, res, next) {
  try {
    const header = req.headers.authorization || "";
    const token = header.startsWith("Bearer ") ? header.slice(7) : null;
    if (!token) return res.status(401).json({ error: "Token mancante" });
    const payload = jwt.verify(token, config.jwtSecret);
    const user = await get("SELECT id, username, display_name, email, role FROM users WHERE id = ?", [payload.sub]);
    if (!user) return res.status(401).json({ error: "Utente non trovato" });
    req.user = user;
    return next();
  } catch (error) {
    return res.status(401).json({ error: "Token non valido" });
  }
}

function requireAdmin(req, res, next) {
  if (req.user?.role !== "admin") return res.status(403).json({ error: "Admin richiesto" });
  return next();
}

module.exports = { requireAdmin, requireAuth };
