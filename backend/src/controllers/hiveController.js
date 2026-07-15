const { pool } = require('../config/db');
const { validateHive } = require('../utils/validation');
const { logAudit } = require('../utils/audit');

// Pomoćna: da li tip košnice postoji I da je aktivan.
async function activeHiveTypeExists(id) {
  const [rows] = await pool.query('SELECT id FROM hive_types WHERE id = ? AND is_active = 1', [id]);
  return rows.length > 0;
}

// GET /api/hive — lista košnica prijavljenog pčelara.
// Za svaku vraća i AKTIVNU maticu (iz aktivne dodele) i POSLEDNJU ocenu kvaliteta.
async function list(req, res) {
  try {
    const ownerId = req.user.user_id;
    const { apiary_name, location, hive_type_id } = req.query;

    // Filteri se grade dinamički — samo oni koje je korisnik poslao.
    const where = ['h.owner_id = ?', 'h.is_archived = 0'];
    const params = [ownerId];
    if (apiary_name) { where.push('h.apiary_name LIKE ?'); params.push(`%${apiary_name}%`); }
    if (location)    { where.push('h.location LIKE ?');    params.push(`%${location}%`); }
    if (hive_type_id){ where.push('h.hive_type_id = ?');   params.push(hive_type_id); }

    const [rows] = await pool.query(
      `SELECT h.id, h.code, h.apiary_name, h.location, h.note, h.hive_type_id,
              ht.name AS hive_type_name,
              q.id AS active_queen_id, q.queen_code AS active_queen_code,
              q.marking_color AS active_queen_color,
              (SELECT qc.total_score FROM queen_quality_checks qc
                 WHERE qc.assignment_id = a.id
                 ORDER BY qc.check_date DESC, qc.id DESC LIMIT 1) AS last_score
         FROM hive h
         JOIN hive_types ht ON ht.id = h.hive_type_id
         LEFT JOIN queen_hive_assignments a
                ON a.hive_id = h.id AND a.assignment_status = 'active'
         LEFT JOIN queens q ON q.id = a.queen_id
        WHERE ${where.join(' AND ')}
        ORDER BY h.code`,
      params
    );
    res.json({ hives: rows });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Greška na serveru' });
  }
}

// GET /api/hive/:id — detalji jedne košnice (samo vlasnik).
async function details(req, res) {
  try {
    const ownerId = req.user.user_id;

    const [hives] = await pool.query(
      `SELECT h.*, ht.name AS hive_type_name
         FROM hive h JOIN hive_types ht ON ht.id = h.hive_type_id
        WHERE h.id = ? AND h.owner_id = ?`,
      [req.params.id, ownerId]
    );
    if (hives.length === 0) return res.status(404).json({ message: 'Košnica ne postoji' });
    const hive = hives[0];

    // Aktivna matica (ako postoji)
    const [aq] = await pool.query(
      `SELECT q.id, q.queen_code, q.marking_color, q.status,
              a.id AS assignment_id, a.assigned_at
         FROM queen_hive_assignments a
         JOIN queens q ON q.id = a.queen_id
        WHERE a.hive_id = ? AND a.assignment_status = 'active'
        LIMIT 1`,
      [hive.id]
    );

    // Sve kontrole kvaliteta vezane za ovu košnicu (kroz sve dodele), najnovije prve
    const [checks] = await pool.query(
      `SELECT qc.id, qc.check_date, qc.queen_seen, qc.total_score, qc.recommendation, q.queen_code
         FROM queen_quality_checks qc
         JOIN queen_hive_assignments a ON a.id = qc.assignment_id
         JOIN queens q ON q.id = a.queen_id
        WHERE a.hive_id = ?
        ORDER BY qc.check_date DESC, qc.id DESC`,
      [hive.id]
    );

    res.json({ hive, active_queen: aq[0] || null, quality_checks: checks });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Greška na serveru' });
  }
}

// POST /api/hive — dodavanje nove košnice (owner_id iz tokena).
async function create(req, res) {
  try {
    const ownerId = req.user.user_id;
    const { code, hive_type_id, apiary_name, location, note } = req.body;

    const errors = validateHive({ code, hive_type_id, apiary_name });
    if (Object.keys(errors).length) {
      return res.status(400).json({ message: 'Validacija nije prošla', errors });
    }
    if (!(await activeHiveTypeExists(hive_type_id))) {
      return res.status(400).json({ message: 'Izaberite validan tip košnice' });
    }

    try {
      const [result] = await pool.query(
        `INSERT INTO hive (owner_id, code, hive_type_id, apiary_name, location, note)
         VALUES (?, ?, ?, ?, ?, ?)`,
        [ownerId, code.trim(), hive_type_id, apiary_name.trim(), location || null, note || null]
      );
      await logAudit({ userId: ownerId, action: 'create_hive', entityType: 'hive', entityId: result.insertId, ip: req.ip });
      const [rows] = await pool.query('SELECT * FROM hive WHERE id = ?', [result.insertId]);
      res.status(201).json({ hive: rows[0] });
    } catch (e) {
      // UNIQUE(owner_id, code) — baza kao sigurnosna mreža za jedinstvenost oznake.
      if (e.code === 'ER_DUP_ENTRY') return res.status(409).json({ message: 'Oznaka košnice već postoji' });
      throw e;
    }
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Greška na serveru' });
  }
}

// PUT /api/hive/:id — izmena (samo vlasnik).
async function update(req, res) {
  try {
    const ownerId = req.user.user_id;
    const { code, hive_type_id, apiary_name, location, note } = req.body;

    const [owned] = await pool.query('SELECT id FROM hive WHERE id = ? AND owner_id = ?', [req.params.id, ownerId]);
    if (owned.length === 0) return res.status(404).json({ message: 'Košnica ne postoji' });

    const errors = validateHive({ code, hive_type_id, apiary_name });
    if (Object.keys(errors).length) {
      return res.status(400).json({ message: 'Validacija nije prošla', errors });
    }
    if (!(await activeHiveTypeExists(hive_type_id))) {
      return res.status(400).json({ message: 'Izaberite validan tip košnice' });
    }

    try {
      await pool.query(
        `UPDATE hive SET code = ?, hive_type_id = ?, apiary_name = ?, location = ?, note = ? WHERE id = ?`,
        [code.trim(), hive_type_id, apiary_name.trim(), location || null, note || null, req.params.id]
      );
      await logAudit({ userId: ownerId, action: 'update_hive', entityType: 'hive', entityId: Number(req.params.id), ip: req.ip });
      const [rows] = await pool.query('SELECT * FROM hive WHERE id = ?', [req.params.id]);
      res.json({ hive: rows[0] });
    } catch (e) {
      if (e.code === 'ER_DUP_ENTRY') return res.status(409).json({ message: 'Oznaka košnice već postoji' });
      throw e;
    }
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Greška na serveru' });
  }
}

// DELETE /api/hive/:id — arhiviranje (logičko brisanje, zapis ostaje u bazi).
async function archive(req, res) {
  try {
    const ownerId = req.user.user_id;
    const [owned] = await pool.query('SELECT id FROM hive WHERE id = ? AND owner_id = ?', [req.params.id, ownerId]);
    if (owned.length === 0) return res.status(404).json({ message: 'Košnica ne postoji' });

    await pool.query('UPDATE hive SET is_archived = 1 WHERE id = ?', [req.params.id]);
    await logAudit({ userId: ownerId, action: 'archive_hive', entityType: 'hive', entityId: Number(req.params.id), ip: req.ip });
    res.json({ message: 'Košnica je arhivirana' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Greška na serveru' });
  }
}

module.exports = { list, details, create, update, archive };
