const { pool } = require('../config/db');
const { validateQualityCheck } = require('../utils/validation');
const { logAudit } = require('../utils/audit');

const today = () => new Date().toISOString().slice(0, 10);

// Dodela mora pripadati korisniku (preko vlasništva matice).
async function getOwnedAssignment(assignmentId, ownerId) {
  const [rows] = await pool.query(
    `SELECT a.* FROM queen_hive_assignments a
       JOIN queens q ON q.id = a.queen_id
      WHERE a.id = ? AND q.owner_id = ?`,
    [assignmentId, ownerId]
  );
  return rows[0] || null;
}

// Kontrola mora pripadati korisniku (kontrola -> dodela -> matica -> vlasnik).
async function getOwnedCheck(checkId, ownerId) {
  const [rows] = await pool.query(
    `SELECT qc.* FROM queen_quality_checks qc
       JOIN queen_hive_assignments a ON a.id = qc.assignment_id
       JOIN queens q ON q.id = a.queen_id
      WHERE qc.id = ? AND q.owner_id = ?`,
    [checkId, ownerId]
  );
  return rows[0] || null;
}

// GET /api/queen-quality-checks — lista sa filterima
async function list(req, res) {
  try {
    const ownerId = req.user.user_id;
    const { assignment_id, checked_by, date_from, date_to, recommendation } = req.query;

    const where = ['q.owner_id = ?'];
    const params = [ownerId];
    if (assignment_id) { where.push('qc.assignment_id = ?'); params.push(assignment_id); }
    if (checked_by)    { where.push('qc.checked_by = ?');    params.push(checked_by); }
    if (date_from)     { where.push('qc.check_date >= ?');   params.push(date_from); }
    if (date_to)       { where.push('qc.check_date <= ?');   params.push(date_to); }
    if (recommendation){ where.push('qc.recommendation = ?');params.push(recommendation); }

    const [rows] = await pool.query(
      `SELECT qc.id, qc.assignment_id, qc.check_date, qc.queen_seen, qc.eggs_seen,
              qc.total_score, qc.recommendation, qc.checked_by,
              q.queen_code, h.code AS hive_code
         FROM queen_quality_checks qc
         JOIN queen_hive_assignments a ON a.id = qc.assignment_id
         JOIN queens q ON q.id = a.queen_id
         JOIN hive h ON h.id = a.hive_id
        WHERE ${where.join(' AND ')}
        ORDER BY qc.check_date DESC, qc.id DESC`,
      params
    );
    res.json({ checks: rows });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Greška na serveru' });
  }
}

// GET /api/queen-quality-checks/:id
async function details(req, res) {
  try {
    const ownerId = req.user.user_id;
    const [rows] = await pool.query(
      `SELECT qc.*, q.queen_code, h.code AS hive_code
         FROM queen_quality_checks qc
         JOIN queen_hive_assignments a ON a.id = qc.assignment_id
         JOIN queens q ON q.id = a.queen_id
         JOIN hive h ON h.id = a.hive_id
        WHERE qc.id = ? AND q.owner_id = ?`,
      [req.params.id, ownerId]
    );
    if (!rows.length) return res.status(404).json({ message: 'Kontrola ne postoji' });
    res.json({ check: rows[0] });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Greška na serveru' });
  }
}

// GET /api/queen-quality-checks/assignment/:assignmentId
async function byAssignment(req, res) {
  try {
    const ownerId = req.user.user_id;
    const a = await getOwnedAssignment(req.params.assignmentId, ownerId);
    if (!a) return res.status(404).json({ message: 'Dodela ne postoji' });

    const [rows] = await pool.query(
      `SELECT * FROM queen_quality_checks WHERE assignment_id = ? ORDER BY check_date DESC, id DESC`,
      [req.params.assignmentId]
    );
    res.json({ checks: rows });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Greška na serveru' });
  }
}

// POST /api/queen-quality-checks — kreiranje kontrole za SVOJU AKTIVNU dodelu.
async function create(req, res) {
  try {
    const ownerId = req.user.user_id;
    const {
      assignment_id, check_date, queen_seen, eggs_seen,
      brood_score, laying_score, calmness_score, productivity_score, health_score, note,
    } = req.body;

    if (!assignment_id) return res.status(400).json({ message: 'Izaberite dodelu matice košnici' });

    const a = await getOwnedAssignment(assignment_id, ownerId);
    if (!a) return res.status(400).json({ message: 'Dodela za kontrolu nije validna' });
    if (a.assignment_status !== 'active') {
      return res.status(400).json({ message: 'Kontrola se može uneti samo za aktivnu dodelu' });
    }

    const cd = check_date || today();
    const errors = validateQualityCheck(
      { check_date: cd, brood_score, laying_score, calmness_score, productivity_score, health_score, note },
      today()
    );
    if (Object.keys(errors).length) return res.status(400).json({ message: 'Validacija nije prošla', errors });

    // checked_by se NE bira ručno — uzima se iz prijavljenog korisnika.
    // total_score i recommendation NE unosimo — baza ih računa (generisane kolone).
    const [result] = await pool.query(
      `INSERT INTO queen_quality_checks
         (assignment_id, checked_by, check_date, queen_seen, eggs_seen,
          brood_score, laying_score, calmness_score, productivity_score, health_score, note)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [assignment_id, ownerId, cd, queen_seen ? 1 : 0, eggs_seen ? 1 : 0,
       brood_score, laying_score, calmness_score, productivity_score, health_score, note || null]
    );
    await logAudit({ userId: ownerId, action: 'create_quality_check', entityType: 'quality_check', entityId: result.insertId, ip: req.ip });
    const [rows] = await pool.query('SELECT * FROM queen_quality_checks WHERE id = ?', [result.insertId]);
    res.status(201).json({ check: rows[0] });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Greška na serveru' });
  }
}

// PUT /api/queen-quality-checks/:id — izmena (samo vlasnik dodele).
async function update(req, res) {
  try {
    const ownerId = req.user.user_id;
    const existing = await getOwnedCheck(req.params.id, ownerId);
    if (!existing) return res.status(404).json({ message: 'Kontrola ne postoji' });

    const {
      check_date, queen_seen, eggs_seen,
      brood_score, laying_score, calmness_score, productivity_score, health_score, note,
    } = req.body;

    const cd = check_date || existing.check_date;
    const errors = validateQualityCheck(
      { check_date: cd, brood_score, laying_score, calmness_score, productivity_score, health_score, note },
      today()
    );
    if (Object.keys(errors).length) return res.status(400).json({ message: 'Validacija nije prošla', errors });

    await pool.query(
      `UPDATE queen_quality_checks
          SET check_date = ?, queen_seen = ?, eggs_seen = ?,
              brood_score = ?, laying_score = ?, calmness_score = ?, productivity_score = ?, health_score = ?, note = ?
        WHERE id = ?`,
      [cd, queen_seen ? 1 : 0, eggs_seen ? 1 : 0,
       brood_score, laying_score, calmness_score, productivity_score, health_score, note || null, req.params.id]
    );
    await logAudit({ userId: ownerId, action: 'update_quality_check', entityType: 'quality_check', entityId: Number(req.params.id), ip: req.ip });
    const [rows] = await pool.query('SELECT * FROM queen_quality_checks WHERE id = ?', [req.params.id]);
    res.json({ check: rows[0] });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Greška na serveru' });
  }
}

// DELETE /api/queen-quality-checks/:id — brisanje POGREŠNO unete kontrole.
async function remove(req, res) {
  try {
    const ownerId = req.user.user_id;
    const existing = await getOwnedCheck(req.params.id, ownerId);
    if (!existing) return res.status(404).json({ message: 'Kontrola ne postoji' });

    await pool.query('DELETE FROM queen_quality_checks WHERE id = ?', [req.params.id]);
    await logAudit({ userId: ownerId, action: 'delete_quality_check', entityType: 'quality_check', entityId: Number(req.params.id), ip: req.ip });
    res.json({ message: 'Kontrola je obrisana' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Greška na serveru' });
  }
}

module.exports = { list, details, byAssignment, create, update, remove };
