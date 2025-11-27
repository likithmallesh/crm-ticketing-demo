// crm.js
const db = require('./db');

// Simulate network/API latency
const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

async function createCase({ email, subject }) {
  await wait(200); // simulate API call
  return new Promise((resolve, reject) => {
    db.run(
      `INSERT INTO crm_cases (external_ref, customer_email, subject, status)
       VALUES (?, ?, ?, 'Open')`,
      [`CASE-${Date.now()}`, email, subject],
      function (err) {
        if (err) return reject(err);
        resolve({ crm_case_id: this.lastID, external_ref: `CASE-${Date.now()}` });
      }
    );
  });
}

async function updateCaseStatus(crm_case_id, status) {
  await wait(200);
  return new Promise((resolve, reject) => {
    db.run(
      `UPDATE crm_cases SET status = ?, updated_at = CURRENT_TIMESTAMP WHERE crm_case_id = ?`,
      [status, crm_case_id],
      function (err) {
        if (err) return reject(err);
        resolve(true);
      }
    );
  });
}

async function getCase(crm_case_id) {
  return new Promise((resolve, reject) => {
    db.get(
      `SELECT * FROM crm_cases WHERE crm_case_id = ?`,
      [crm_case_id],
      (err, row) => {
        if (err) return reject(err);
        resolve(row);
      }
    );
  });
}

module.exports = { createCase, updateCaseStatus, getCase };