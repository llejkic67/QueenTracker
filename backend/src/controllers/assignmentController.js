const { pool } = require('../config/db');
const { logAudit } = require('../utils/audit');

const today = () => new Date().toISOString().slice(0, 10);

// Vraća dodelu SAMO ako pripada korisniku (preko vlasništva matice), inače null.
async function getOwnedAssignment(id, ownerId) {
  const [rows] = await pool.query(
    `SELECT a.* FROM queen_hive_assignments a
       JOIN queens q ON q.id = a.queen_id
      WHERE a.id = ? AND q.owner_id = ?`,
    [id, ownerId]
  );
  return rows[0] || null;
}

// GET /api/queen-hive-assignments — istorija dodela sa filterima
async function list(req, res) {
  try {
    const ownerId = req.user.user_id;
    const { queen_id, hive_id, assignment_status } = req.query;

    const where = ['q.owner_id = ?'];
    const params = [ownerId];
    if (queen_id)          { where.push('a.queen_id = ?');          params.push(queen_id); }
    if (hive_id)           { where.push('a.hive_id = ?');           params.push(hive_id); }
    if (assignment_status) { where.push('a.assignment_status = ?'); params.push(assignment_status); }

    const [rows] = await pool.query(
      `SELECT a.id, a.queen_id, a.hive_id, a.assigned_at, a.ended_at, a.assignment_status, a.note,
              q.queen_code, h.code AS hive_code
         FROM queen_hive_assignments a
         JOIN queens q ON q.id = a.queen_id
         JOIN hive h ON h.id = a.hive_id
        WHERE ${where.join(' AND ')}
        ORDER BY a.assigned_at DESC, a.id DESC`,
      params
    );
    res.json({ assignments: rows });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Greška na serveru' });
  }
}

// GET /api/queen-hive-assignments/queen/:queenId — sve košnice u kojima je matica bila
async function byQueen(req, res) {
  try {
    const ownerId = req.user.user_id;
    const [q] = await pool.query('SELECT id FROM queens WHERE id = ? AND owner_id = ?', [req.params.queenId, ownerId]);
    if (!q.length) return res.status(404).json({ message: 'Matica ne postoji' });

    const [rows] = await pool.query(
      `SELECT a.id, a.hive_id, a.assigned_at, a.ended_at, a.assignment_status, a.note,
              h.code AS hive_code, h.apiary_name
         FROM queen_hive_assignments a JOIN hive h ON h.id = a.hive_id
        WHERE a.queen_id = ? ORDER BY a.assigned_at DESC, a.id DESC`,
      [req.params.queenId]
    );
    res.json({ assignments: rows });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Greška na serveru' });
  }
}

// GET /api/queen-hive-assignments/hive/:hiveId — istorija matica u jednoj košnici
async function byHive(req, res) {
  try {
    const ownerId = req.user.user_id;
    const [h] = await pool.query('SELECT id FROM hive WHERE id = ? AND owner_id = ?', [req.params.hiveId, ownerId]);
    if (!h.length) return res.status(404).json({ message: 'Košnica ne postoji' });

    const [rows] = await pool.query(
      `SELECT a.id, a.queen_id, a.assigned_at, a.ended_at, a.assignment_status, a.note,
              q.queen_code, q.marking_color
         FROM queen_hive_assignments a JOIN queens q ON q.id = a.queen_id
        WHERE a.hive_id = ? ORDER BY a.assigned_at DESC, a.id DESC`,
      [req.params.hiveId]
    );
    res.json({ assignments: rows });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Greška na serveru' });
  }
}

// POST /api/queen-hive-assignments — dodela matice košnici
async function create(req, res) {
  try {
    const ownerId = req.user.user_id;
    const { queen_id, hive_id, note } = req.body;
    const assigned_at = req.body.assigned_at || today();

    if (!queen_id || !hive_id) {
      return res.status(400).json({ message: 'Izaberite maticu i košnicu' });
    }

    // Matica i košnica moraju pripadati ISTOM (prijavljenom) korisniku i ne smeju biti arhivirane.
    const [qRows] = await pool.query('SELECT id FROM queens WHERE id = ? AND owner_id = ? AND is_archived = 0', [queen_id, ownerId]);
    if (!qRows.length) return res.status(400).json({ message: 'Matica nije validna' });
    const [hRows] = await pool.query('SELECT id FROM hive WHERE id = ? AND owner_id = ? AND is_archived = 0', [hive_id, ownerId]);
    if (!hRows.length) return res.status(400).json({ message: 'Košnica nije validna' });

    // Pravilo: matica i košnica smeju imati samo JEDNU aktivnu dodelu.
    const [aq] = await pool.query("SELECT id FROM queen_hive_assignments WHERE queen_id = ? AND assignment_status = 'active'", [queen_id]);
    if (aq.length) return res.status(409).json({ message: 'Matica već ima aktivnu dodelu' });
    const [ah] = await pool.query("SELECT id FROM queen_hive_assignments WHERE hive_id = ? AND assignment_status = 'active'", [hive_id]);
    if (ah.length) return res.status(409).json({ message: 'Košnica već ima aktivnu maticu' });

    try {
      const [result] = await pool.query(
        `INSERT INTO queen_hive_assignments (queen_id, hive_id, assigned_at, note) VALUES (?, ?, ?, ?)`,
        [queen_id, hive_id, assigned_at, note || null]
      );
      await logAudit({ userId: ownerId, action: 'create_assignment', entityType: 'assignment', entityId: result.insertId, ip: req.ip });
      const [rows] = await pool.query('SELECT * FROM queen_hive_assignments WHERE id = ?', [result.insertId]);
      res.status(201).json({ assignment: rows[0] });
    } catch (e) {
      // Sigurnosna mreža: UNIQUE nad generisanim ključem (trka dva istovremena zahteva).
      if (e.code === 'ER_DUP_ENTRY') return res.status(409).json({ message: 'Matica ili košnica već imaju aktivnu dodelu' });
      throw e;
    }
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Greška na serveru' });
  }
}

// PUT /api/queen-hive-assignments/:id/end — zatvaranje aktivne dodele
async function end(req, res) {
  try {
    const ownerId = req.user.user_id;
    const a = await getOwnedAssignment(req.params.id, ownerId);
    if (!a) return res.status(404).json({ message: 'Dodela ne postoji' });
    if (a.assignment_status !== 'active') {
      return res.status(400).json({ message: 'Dodela je već završena' });
    }

    const ended_at = req.body.ended_at || today();
    // Datumi su 'YYYY-MM-DD' stringovi, pa poređenje po stringu = poređenje po datumu.
    if (ended_at < a.assigned_at) {
      return res.status(400).json({ message: 'Datum završetka ne sme biti pre datuma dodele' });
    }

    await pool.query(
      "UPDATE queen_hive_assignments SET assignment_status = 'ended', ended_at = ? WHERE id = ?",
      [ended_at, req.params.id]
    );
    await logAudit({ userId: ownerId, action: 'end_assignment', entityType: 'assignment', entityId: Number(req.params.id), ip: req.ip });
    const [rows] = await pool.query('SELECT * FROM queen_hive_assignments WHERE id = ?', [req.params.id]);
    res.json({ assignment: rows[0] });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Greška na serveru' });
  }
}

module.exports = { list, byQueen, byHive, create, end };
