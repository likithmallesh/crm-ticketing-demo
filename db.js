// db.js
const sqlite3 = require('sqlite3').verbose();
const path = require('path');

// Persisted DB file (./data.db)
const db = new sqlite3.Database(path.join(__dirname, 'data.db'));

db.serialize(() => {
  // Tickets table
  db.run(`
    CREATE TABLE IF NOT EXISTS tickets (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      email TEXT NOT NULL,
      phone TEXT,
      company TEXT,
      subject TEXT NOT NULL,
      description TEXT NOT NULL,
      priority TEXT CHECK(priority IN ('Low','Medium','High')) DEFAULT 'Low',
      status TEXT CHECK(status IN ('Open','In Progress','Resolved')) DEFAULT 'Open',
      crm_case_id INTEGER,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      resolved_at DATETIME
    )
  `);

  // Simulated CRM cases table
  db.run(`
    CREATE TABLE IF NOT EXISTS crm_cases (
      crm_case_id INTEGER PRIMARY KEY AUTOINCREMENT,
      external_ref TEXT,            -- e.g., SFDC CaseNumber
      customer_email TEXT,
      subject TEXT,
      status TEXT CHECK(status IN ('Open','In Progress','Resolved')) DEFAULT 'Open',
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )
  `);
});

module.exports = db;