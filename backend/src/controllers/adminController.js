const { pool } = require('../config/db');
const { logAudit } = require('../utils/audit');

// GET /api/admin/users — svi korisnici
async function listUsers(req, res) {
  try {
    const [rows] = await pool.query(
      `SELECT id, username, first_name, last_name, email, role, is_active, created_at
         FROM users ORDER BY id`
    );
    res.json({ users: rows });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Greška na serveru' });
  }
}

// GET /api/admin/users/:id — detalji korisnika + broj njegovih košnica/matica
async function userDetails(req, res) {
  try {
    const [rows] = await pool.query(
      `SELECT id, username, first_name, last_name, email, role, is_active, created_at
         FROM users WHERE id = ?`,
      [req.params.id]
    );
    if (!rows.length) return res.status(404).json({ message: 'Korisnik ne postoji' });

    const [countRows] = await pool.query(
      `SELECT (SELECT COUNT(*) FROM hive   WHERE owner_id = ?) AS hives,
              (SELECT COUNT(*) FROM queens WHERE owner_id = ?) AS queens`,
      [req.params.id, req.params.id]
    );
    res.json({ user: rows[0], counts: countRows[0] });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Greška na serveru' });
  }
}

// PUT /api/admin/users/:id/role — promena uloge (pcelar/admin)
async function changeRole(req, res) {
  try {
    const { role } = req.body;
    if (!['pcelar', 'admin'].includes(role)) {
      return res.status(400).json({ message: 'Uloga nije validna' });
    }
    // Zaštita: admin ne sme sam sebi da menja ulogu (da se ne zaključa).
    if (Number(req.params.id) === req.user.user_id) {
      return res.status(400).json({ message: 'Ne možete menjati sopstvenu ulogu' });
    }
    const [r] = await pool.query('UPDATE users SET role = ? WHERE id = ?', [role, req.params.id]);
    if (!r.affectedRows) return res.status(404).json({ message: 'Korisnik ne postoji' });

    await logAudit({ userId: req.user.user_id, action: 'change_role', entityType: 'user', entityId: Number(req.params.id), details: { role }, ip: req.ip });
    res.json({ message: 'Uloga je promenjena' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Greška na serveru' });
  }
}

// PUT /api/admin/users/:id/status — aktiviranje/deaktiviranje naloga
async function changeStatus(req, res) {
  try {
    const { is_active } = req.body;
    if (typeof is_active !== 'boolean') {
      return res.status(400).json({ message: 'Status nije validan' });
    }
    // Zaštita: admin ne sme sam sebe da deaktivira.
    if (Number(req.params.id) === req.user.user_id) {
      return res.status(400).json({ message: 'Ne možete deaktivirati sopstveni nalog' });
    }
    const [r] = await pool.query('UPDATE users SET is_active = ? WHERE id = ?', [is_active ? 1 : 0, req.params.id]);
    if (!r.affectedRows) return res.status(404).json({ message: 'Korisnik ne postoji' });

    await logAudit({ userId: req.user.user_id, action: is_active ? 'activate_user' : 'deactivate_user', entityType: 'user', entityId: Number(req.params.id), ip: req.ip });
    res.json({ message: is_active ? 'Nalog je aktiviran' : 'Nalog je deaktiviran' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Greška na serveru' });
  }
}

// GET /api/admin/stats — statistika sistema
async function stats(req, res) {
  try {
    const [rows] = await pool.query(
      `SELECT
         (SELECT COUNT(*) FROM users)                AS users,
         (SELECT COUNT(*) FROM hive)                 AS hives,
         (SELECT COUNT(*) FROM queens)               AS queens,
         (SELECT COUNT(*) FROM queen_quality_checks) AS quality_checks`
    );
    res.json({ stats: rows[0] });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Greška na serveru' });
  }
}

// GET /api/admin/audit-log — evidencija aktivnosti sistema
async function auditLog(req, res) {
  try {
    const limit = Math.min(Number(req.query.limit) || 100, 500);
    const [rows] = await pool.query(
      `SELECT al.id, al.action, al.entity_type, al.entity_id, al.details, al.ip_address, al.created_at,
              u.username
         FROM audit_log al
         LEFT JOIN users u ON u.id = al.user_id
        ORDER BY al.id DESC
        LIMIT ?`,
      [limit]
    );
    res.json({ entries: rows });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Greška na serveru' });
  }
}

module.exports = { listUsers, userDetails, changeRole, changeStatus, stats, auditLog };
