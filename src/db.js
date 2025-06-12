const Database = require('sqlite3').verbose().Database;
const path = require('path');

const db = new Database(path.join(__dirname, '..', 'storyblocks.db'));

// Initialize tables
const init = () => {
  db.serialize(() => {
    db.run(`CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      email TEXT UNIQUE,
      password_hash TEXT,
      verified INTEGER DEFAULT 0,
      verification_code TEXT,
      storage_limit INTEGER,
      credits INTEGER,
      model TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      temperature REAL DEFAULT 0.7,
      credit_limit INTEGER,
      locked INTEGER DEFAULT 0
    )`);
    // ensure columns exist in older databases
    db.run('ALTER TABLE users ADD COLUMN storage_limit INTEGER', () => {});
    db.run('ALTER TABLE users ADD COLUMN credits INTEGER', () => {});
    db.run('ALTER TABLE users ADD COLUMN model TEXT', () => {});
    db.run('ALTER TABLE users ADD COLUMN created_at DATETIME', () => {});
    db.run('ALTER TABLE users ADD COLUMN temperature REAL DEFAULT 0.7', () => {});
      db.run('ALTER TABLE users ADD COLUMN credit_limit INTEGER', () => {});
      db.run('ALTER TABLE users ADD COLUMN locked INTEGER DEFAULT 0', () => {});

    db.run(`CREATE TABLE IF NOT EXISTS stories (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER,
      title TEXT,
      genre TEXT,
      writing_style TEXT,
      plot_summary TEXT,
      pages_per_block INTEGER,
      perspective TEXT,
      interactive_mode INTEGER DEFAULT 1,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )`);

    db.run(`CREATE TABLE IF NOT EXISTS blocks (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      story_id INTEGER,
      position INTEGER,
      title TEXT,
      content TEXT,
      from_choice_id INTEGER
    )`);

    db.run(`CREATE TABLE IF NOT EXISTS choices (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      block_id INTEGER,
      choice_text TEXT,
      selected INTEGER DEFAULT 0
    )`);

    // migrations for new columns
    db.run('ALTER TABLE blocks ADD COLUMN from_choice_id INTEGER', () => {});
    db.run('ALTER TABLE choices ADD COLUMN selected INTEGER DEFAULT 0', () => {});
  });
};

module.exports = { db, init };
