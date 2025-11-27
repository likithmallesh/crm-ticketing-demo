// analytics.js
const db = require('./db');

function getSummary() {
  return new Promise((resolve, reject) => {
    const result = {};
    db.serialize(() => {
      db.get(`SELECT COUNT(*) AS total FROM tickets`, [], (err, row) => {
        if (err) return reject(err);
        result.totalTickets = row.total;

        db.all(
          `SELECT status, COUNT(*) AS count FROM tickets GROUP BY status`,
          [],
          (err2, rows) => {
            if (err2) return reject(err2);
            result.byStatus = rows;

            db.all(
              `SELECT priority, COUNT(*) AS count FROM tickets GROUP BY priority`,
              [],
              (err3, rows2) => {
                if (err3) return reject(err3);
                result.byPriority = rows2;

                db.get(
                  `SELECT AVG(
                      CAST((JULIANDAY(resolved_at) - JULIANDAY(created_at)) * 24 * 60 AS INTEGER)
                    ) AS avg_minutes
                   FROM tickets
                   WHERE resolved_at IS NOT NULL`,
                  [],
                  (err4, row2) => {
                    if (err4) return reject(err4);
                    result.avgResolutionMinutes = row2?.avg_minutes || null;
                    resolve(result);
                  }
                );
              }
            );
          }
        );
      });
    });
  });
}

module.exports = { getSummary };