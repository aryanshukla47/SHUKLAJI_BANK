import Database from 'better-sqlite3';
import path from 'path';

const db = new Database('kodbank.db');

// Initialize tables
db.exec(`
  CREATE TABLE IF NOT EXISTS KodUser (
    uid TEXT PRIMARY KEY,
    username TEXT UNIQUE NOT NULL,
    email TEXT UNIQUE NOT NULL,
    password TEXT NOT NULL,
    balance REAL DEFAULT 100000.0,
    phone TEXT,
    role TEXT DEFAULT 'customer'
  );

  CREATE TABLE IF NOT EXISTS UserToken (
    tid INTEGER PRIMARY KEY AUTOINCREMENT,
    token TEXT NOT NULL,
    uid TEXT NOT NULL,
    expiry TEXT NOT NULL,
    FOREIGN KEY (uid) REFERENCES KodUser(uid)
  );

  CREATE TABLE IF NOT EXISTS Transactions (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    sender_uid TEXT NOT NULL,
    receiver_uid TEXT NOT NULL,
    amount REAL NOT NULL,
    type TEXT NOT NULL, -- 'transfer', 'deposit', 'withdrawal'
    description TEXT,
    timestamp TEXT DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (sender_uid) REFERENCES KodUser(uid),
    FOREIGN KEY (receiver_uid) REFERENCES KodUser(uid)
  );
`);

export default db;
