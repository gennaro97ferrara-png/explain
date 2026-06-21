const fs = require("fs");
const path = require("path");
const sqlite3 = require("sqlite3").verbose();
const { config } = require("../config");

let db;

function openDatabase(filename = config.databaseUrl) {
  if (db) return db;
  db = new sqlite3.Database(filename);
  return db;
}

function run(sql, params = []) {
  return new Promise((resolve, reject) => {
    openDatabase().run(sql, params, function onRun(err) {
      if (err) reject(err);
      else resolve({ id: this.lastID, changes: this.changes });
    });
  });
}

function get(sql, params = []) {
  return new Promise((resolve, reject) => {
    openDatabase().get(sql, params, (err, row) => (err ? reject(err) : resolve(row)));
  });
}

function all(sql, params = []) {
  return new Promise((resolve, reject) => {
    openDatabase().all(sql, params, (err, rows) => (err ? reject(err) : resolve(rows)));
  });
}

async function migrate() {
  const schemaPath = path.join(__dirname, "schema.sql");
  const schema = fs.readFileSync(schemaPath, "utf8");
  await new Promise((resolve, reject) => {
    openDatabase().exec(schema, (err) => (err ? reject(err) : resolve()));
  });
}

function closeDatabase() {
  return new Promise((resolve, reject) => {
    if (!db) return resolve();
    db.close((err) => {
      db = undefined;
      return err ? reject(err) : resolve();
    });
  });
}

function useDatabase(filename) {
  db = new sqlite3.Database(filename);
  return db;
}

module.exports = { all, closeDatabase, get, migrate, openDatabase, run, useDatabase };
