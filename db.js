const sqlite3 = require('sqlite3').verbose();
const db = new sqlite3.Database('story.db');

db.serialize(() => {
  db.run(`CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT,
    credits INTEGER DEFAULT 0
  )`);
  db.run(`CREATE TABLE IF NOT EXISTS blocks (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    content TEXT,
    choices TEXT
  )`);
});

module.exports = db;
