const { pool } = require('../config/db');

// Upisuje događaj u audit_log (evidencija aktivnosti — logout, admin akcije...).
// Namerno "tiho": ako upis loga padne, ne sme da obori glavnu akciju,
// zato je ceo poziv u try/catch.
async function logAudit({
  userId = null,
  action,
  entityType = null,
  entityId = null,
  details = null,
  ip = null,
}) {
  try {
    await pool.query(
      `INSERT INTO audit_log (user_id, action, entity_type, entity_id, details, ip_address)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [userId, action, entityType, entityId, details ? JSON.stringify(details) : null, ip]
    );
  } catch (err) {
    console.error('audit_log greška:', err.message);
  }
}

module.exports = { logAudit };
