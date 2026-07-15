const { pool } = require('../config/db');
const { validateQueen } = require('../utils/validation');
const { markingColorForYear } = require('../utils/marking');
const { logAudit } = require('../utils/audit');

const currentYear = () => new Date().getFullYear();

async function activeBreedExists(id) {
  const [rows] = await pool.query('SELECT id FROM queen_breeds WHERE id = ? AND is_active = 1', [id]);
  return rows.length > 0;
}

// GET /api/queens — lista matica prijavljenog pčelara.
// Trenutna košnica se IZVODI iz aktivne dodele (nema kolone current_hive_id).
async function list(req, res) {
  try {
    const ownerId = req.user.user_id;
    const { status, breed_id, marking_color, birth_year, current_hive_id } = req.query;

    const where = ['q.owner_id = ?', 'q.is_archived = 0'];
    const params = [ownerId];
    if (status)          { where.push('q.status = ?');        params.push(status); }
    if (breed_id)        { where.push('q.breed_id = ?');      params.push(breed_id); }
    if (marking_color)   { where.push('q.marking_color = ?'); params.push(marking_color); }
    if (birth_year)      { where.push('q.birth_year = ?');    params.push(birth_year); }
    if (current_hive_id) { where.push('a.hive_id = ?');       params.push(current_hive_id); }

    const [rows] = await pool.query(
      `SELECT q.id, q.queen_code, q.breed_id, q.birth_year, q.marking_color, q.origin, q.status,
              b.name AS breed_name,
              h.id AS current_hive_id, h.code AS current_hive_code,
              (SELECT AVG(qc.total_score) FROM queen_quality_checks qc
                 JOIN queen_hive_assignments a2 ON a2.id = qc.assignment_id
                WHERE a2.queen_id = q.id) AS avg_score
         FROM queens q
         JOIN queen_breeds b ON b.id = q.breed_id
         LEFT JOIN queen_hive_assignments a ON a.queen_id = q.id AND a.assignment_status = 'active'
         LEFT JOIN hive h ON h.id = a.hive_id
        WHERE ${where.join(' AND ')}
        ORDER BY q.queen_code`,
      params
    );
    res.json({ queens: rows });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Greška na serveru' });
  }
}

// GET /api/queens/:id — detalji + profil kvaliteta (računat iz kontrola).
async function details(req, res) {
  try {
    const ownerId = req.user.user_id;

    const [qs] = await pool.query(
      `SELECT q.*, b.name AS breed_name
         FROM queens q JOIN queen_breeds b ON b.id = q.breed_id
        WHERE q.id = ? AND q.owner_id = ?`,
      [req.params.id, ownerId]
    );
    if (qs.length === 0) return res.status(404).json({ message: 'Matica ne postoji' });
    const queen = qs[0];

    // Trenutna košnica (iz aktivne dodele)
    const [cur] = await pool.query(
      `SELECT h.id, h.code, h.apiary_name, a.id AS assignment_id, a.assigned_at
         FROM queen_hive_assignments a JOIN hive h ON h.id = a.hive_id
        WHERE a.queen_id = ? AND a.assignment_status = 'active' LIMIT 1`,
      [queen.id]
    );

    // Istorija kontrola kvaliteta (kroz sve dodele ove matice), najnovije prve
    const [checks] = await pool.query(
      `SELECT qc.id, qc.check_date, qc.queen_seen, qc.eggs_seen, qc.total_score, qc.recommendation, h.code AS hive_code
         FROM queen_quality_checks qc
         JOIN queen_hive_assignments a ON a.id = qc.assignment_id
         JOIN hive h ON h.id = a.hive_id
        WHERE a.queen_id = ?
        ORDER BY qc.check_date DESC, qc.id DESC`,
      [queen.id]
    );

    // Profil kvaliteta se NE čuva kao tabela — računa se iz istorije kontrola.
    const scores = checks.map((c) => Number(c.total_score)).filter((n) => !Number.isNaN(n));
    const avg = scores.length ? scores.reduce((s, n) => s + n, 0) / scores.length : null;
    const stats = {
      age: currentYear() - queen.birth_year,
      avg_score: avg !== null ? Number(avg.toFixed(2)) : null,
      last_score: checks[0] ? Number(checks[0].total_score) : null,
      last_recommendation: checks[0] ? checks[0].recommendation : null,
      last_check_date: checks[0] ? checks[0].check_date : null,
      checks_count: checks.length,
    };

    res.json({ queen, current_hive: cur[0] || null, quality_checks: checks, stats });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Greška na serveru' });
  }
}

// POST /api/queens — dodavanje nove matice (owner_id iz tokena).
async function create(req, res) {
  try {
    const ownerId = req.user.user_id;
    let { queen_code, breed_id, birth_year, marking_color, origin, status, note } = req.body;

    const errors = validateQueen({ queen_code, breed_id, birth_year, marking_color, origin, status }, currentYear());
    if (Object.keys(errors).length) {
      return res.status(400).json({ message: 'Validacija nije prošla', errors });
    }
    if (!(await activeBreedExists(breed_id))) {
      return res.status(400).json({ message: 'Izaberite validnu rasu matice' });
    }

    // Ako boja nije zadata, aplikacija je predlaže na osnovu godine izleganja.
    if (!marking_color) marking_color = markingColorForYear(birth_year);

    try {
      const [result] = await pool.query(
        `INSERT INTO queens (owner_id, queen_code, breed_id, birth_year, marking_color, origin, status, note)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
        [ownerId, queen_code.trim(), breed_id, birth_year, marking_color, origin || 'nepoznato', status || 'aktivna', note || null]
      );
      await logAudit({ userId: ownerId, action: 'create_queen', entityType: 'queen', entityId: result.insertId, ip: req.ip });
      const [rows] = await pool.query('SELECT * FROM queens WHERE id = ?', [result.insertId]);
      res.status(201).json({ queen: rows[0] });
    } catch (e) {
      if (e.code === 'ER_DUP_ENTRY') return res.status(409).json({ message: 'Oznaka matice već postoji' });
      throw e;
    }
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Greška na serveru' });
  }
}

// PUT /api/queens/:id — izmena (samo vlasnik).
async function update(req, res) {
  try {
    const ownerId = req.user.user_id;
    let { queen_code, breed_id, birth_year, marking_color, origin, status, note } = req.body;

    const [owned] = await pool.query('SELECT id FROM queens WHERE id = ? AND owner_id = ?', [req.params.id, ownerId]);
    if (owned.length === 0) return res.status(404).json({ message: 'Matica ne postoji' });

    const errors = validateQueen({ queen_code, breed_id, birth_year, marking_color, origin, status }, currentYear());
    if (Object.keys(errors).length) {
      return res.status(400).json({ message: 'Validacija nije prošla', errors });
    }
    if (!(await activeBreedExists(breed_id))) {
      return res.status(400).json({ message: 'Izaberite validnu rasu matice' });
    }
    if (!marking_color) marking_color = markingColorForYear(birth_year);

    try {
      await pool.query(
        `UPDATE queens SET queen_code = ?, breed_id = ?, birth_year = ?, marking_color = ?, origin = ?, status = ?, note = ? WHERE id = ?`,
        [queen_code.trim(), breed_id, birth_year, marking_color, origin || 'nepoznato', status || 'aktivna', note || null, req.params.id]
      );
      await logAudit({ userId: ownerId, action: 'update_queen', entityType: 'queen', entityId: Number(req.params.id), ip: req.ip });
      const [rows] = await pool.query('SELECT * FROM queens WHERE id = ?', [req.params.id]);
      res.json({ queen: rows[0] });
    } catch (e) {
      if (e.code === 'ER_DUP_ENTRY') return res.status(409).json({ message: 'Oznaka matice već postoji' });
      throw e;
    }
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Greška na serveru' });
  }
}

// DELETE /api/queens/:id — arhiviranje (logičko brisanje).
async function archive(req, res) {
  try {
    const ownerId = req.user.user_id;
    const [owned] = await pool.query('SELECT id FROM queens WHERE id = ? AND owner_id = ?', [req.params.id, ownerId]);
    if (owned.length === 0) return res.status(404).json({ message: 'Matica ne postoji' });

    await pool.query('UPDATE queens SET is_archived = 1 WHERE id = ?', [req.params.id]);
    await logAudit({ userId: ownerId, action: 'archive_queen', entityType: 'queen', entityId: Number(req.params.id), ip: req.ip });
    res.json({ message: 'Matica je arhivirana' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Greška na serveru' });
  }
}

module.exports = { list, details, create, update, archive };
