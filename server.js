// server.js
const express = require('express');
const cors = require('cors');
const db = require('./db');
const crm = require('./crm');
const analytics = require('./analytics');

const app = express();
app.use(cors());
app.use(express.json());
app.use(express.static('public'));

// Create ticket and sync to CRM
app.post('/api/tickets', async (req, res) => {
  try {
    const {
      name,
      email,
      phone,
      company,
      subject,
      description,
      priority = 'Low'
    } = req.body;

    // Basic validation
    if (!name || !email || !subject || !description) {
      return res.status(400).json({ error: 'Missing required fields.' });
    }

    // Insert ticket locally
    db.run(
      `INSERT INTO tickets (name, email, phone, company, subject, description, priority, status)
       VALUES (?, ?, ?, ?, ?, ?, ?, 'Open')`,
      [name, email, phone || '', company || '', subject, description, priority],
      async function (err) {
        if (err) return res.status(500).json({ error: err.message });

        const ticketId = this.lastID;

        // Sync to CRM (create case)
        const crmCase = await crm.createCase({ email, subject });

        // Update local ticket with crm_case_id
        db.run(
          `UPDATE tickets SET crm_case_id = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?`,
          [crmCase.crm_case_id, ticketId],
          function (err2) {
            if (err2) return res.status(500).json({ error: err2.message });
            res.json({
              message: 'Ticket created and synced to CRM',
              ticketId,
              crmCaseId: crmCase.crm_case_id
            });
          }
        );
      }
    );
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

// Get tickets
app.get('/api/tickets', (req, res) => {
  db.all(`SELECT * FROM tickets ORDER BY created_at DESC`, [], (err, rows) => {
    if (err) return res.status(500).json({ error: err.message });
    res.json(rows);
  });
});

// Update ticket status (sync to CRM)
app.patch('/api/tickets/:id/status', async (req, res) => {
  try {
    const id = req.params.id;
    const { status } = req.body;
    if (!['Open', 'In Progress', 'Resolved'].includes(status)) {
      return res.status(400).json({ error: 'Invalid status.' });
    }

    // Get current ticket
    db.get(`SELECT * FROM tickets WHERE id = ?`, [id], async (err, ticket) => {
      if (err) return res.status(500).json({ error: err.message });
      if (!ticket) return res.status(404).json({ error: 'Ticket not found.' });

      // Update local
      const resolvedAt = status === 'Resolved' ? 'CURRENT_TIMESTAMP' : null;
      const sql =
        `UPDATE tickets SET status = ?, updated_at = CURRENT_TIMESTAMP, resolved_at = ${resolvedAt ? resolvedAt : 'NULL'} WHERE id = ?`;

      db.run(sql, [status, id], async function (err2) {
        if (err2) return res.status(500).json({ error: err2.message });

        // Sync to CRM
        if (ticket.crm_case_id) {
          await crm.updateCaseStatus(ticket.crm_case_id, status);
        }

        res.json({ message: 'Status updated and synced to CRM.' });
      });
    });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

// Get single ticket
app.get('/api/tickets/:id', (req, res) => {
  db.get(`SELECT * FROM tickets WHERE id = ?`, [req.params.id], (err, row) => {
    if (err) return res.status(500).json({ error: err.message });
    if (!row) return res.status(404).json({ error: 'Not found.' });
    res.json(row);
  });
});

// CRM case view (simulate external CRM read)
app.get('/api/crm/:crm_case_id', async (req, res) => {
  try {
    const data = await crm.getCase(parseInt(req.params.crm_case_id, 10));
    if (!data) return res.status(404).json({ error: 'CRM case not found.' });
    res.json(data);
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

// Analytics
app.get('/api/analytics/summary', async (req, res) => {
  try {
    const summary = await analytics.getSummary();
    res.json(summary);
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

const PORT = 3000;
app.listen(PORT, () => console.log(`CRM Ticketing Demo running at http://localhost:${PORT}`));