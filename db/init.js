// db/init.js
// Sets up the SQLite database and creates tables if they don't exist yet.
// SQLite stores everything in one file (db/database.db) - no separate
// database server needed. Great for small/medium sites.

const path = require('path');
const Database = require('better-sqlite3');

const dbPath = path.join(__dirname, 'database.db');
const db = new Database(dbPath);

// Improves performance and reliability for concurrent requests
db.pragma('journal_mode = WAL');

db.exec(`
  CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    email TEXT NOT NULL UNIQUE,
    password_hash TEXT NOT NULL,
    created_at TEXT NOT NULL DEFAULT (datetime('now'))
  );

  -- Products shown on the site (Shop page, homepage, theme pages,
  -- and the individual product page).
  CREATE TABLE IF NOT EXISTS products (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    price REAL NOT NULL,
    theme TEXT NOT NULL,           -- 'Y2K' | 'Femme Fatale' | 'Whimsical'
    tag TEXT,                      -- small label on the card, e.g. "New"
    description TEXT,
    sizes TEXT NOT NULL DEFAULT '[]',   -- JSON array, e.g. ["S","M","L"]
    images TEXT NOT NULL DEFAULT '[]',  -- JSON array of image URLs
    stock INTEGER NOT NULL DEFAULT 0,
    featured INTEGER NOT NULL DEFAULT 0, -- 1 = show on homepage
    created_at TEXT NOT NULL DEFAULT (datetime('now'))
  );

  -- Orders placed via the cart/checkout form
  CREATE TABLE IF NOT EXISTS orders (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    customer_name TEXT NOT NULL,
    phone TEXT NOT NULL,
    address TEXT NOT NULL,
    payment_method TEXT NOT NULL,
    items TEXT NOT NULL,           -- JSON array of {id,name,price,qty}
    total REAL NOT NULL,
    status TEXT NOT NULL DEFAULT 'new', -- new | confirmed | shipped | done
    created_at TEXT NOT NULL DEFAULT (datetime('now'))
  );

  -- Contact form submissions
  CREATE TABLE IF NOT EXISTS messages (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    email TEXT NOT NULL,
    message TEXT NOT NULL,
    created_at TEXT NOT NULL DEFAULT (datetime('now'))
  );
`);

module.exports = db;
