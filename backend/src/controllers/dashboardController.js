const { pool } = require('../config/db');

const RECENT_DAYS = 30;     // "skorašnja" kontrola = u poslednjih 30 dana
const OLD_QUEEN_YEARS = 2;  // matica starija od 2 godine = upozorenje

// GET /api/dashboard/summary — zbirni brojevi + poslednjih 5 kontrola.
async function summary(req, res) {
  try {
    const ownerId = req.user.user_id;

    const [countRows] = await pool.query(
      `SELECT
         (SELECT COUNT(*) FROM hive   WHERE owner_id = ? AND is_archived = 0) AS hives,
         (SELECT COUNT(*) FROM queens WHERE owner_id = ? AND is_archived = 0) AS queens,
         (SELECT COUNT(*) FROM hive h
            WHERE h.owner_id = ? AND h.is_archived = 0
              AND NOT EXISTS (SELECT 1 FROM queen_hive_assignments a
                               WHERE a.hive_id = h.id AND a.assignment_status = 'active')) AS hives_without_queen`,
      [ownerId, ownerId, ownerId]
    );

    const [recent] = await pool.query(
      `SELECT qc.id, qc.check_date, qc.total_score, qc.recommendation,
              q.queen_code, h.code AS hive_code
         FROM queen_quality_checks qc
         JOIN queen_hive_assignments a ON a.id = qc.assignment_id
         JOIN queens q ON q.id = a.queen_id
         JOIN hive h ON h.id = a.hive_id
        WHERE q.owner_id = ?
        ORDER BY qc.check_date DESC, qc.id DESC
        LIMIT 5`,
      [ownerId]
    );

    res.json({ counts: countRows[0], recent_checks: recent });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Greška na serveru' });
  }
}

// GET /api/dashboard/warnings — stvari koje traže reakciju pčelara.
async function warnings(req, res) {
  try {
    const ownerId = req.user.user_id;
    const currentYear = new Date().getFullYear();
    const cutoff = new Date(Date.now() - RECENT_DAYS * 24 * 60 * 60 * 1000).toISOString().slice(0, 10);

    // Matice starije od 2 godine (aktivne)
    const [oldQueens] = await pool.query(
      `SELECT id, queen_code, birth_year, (? - birth_year) AS age
         FROM queens
        WHERE owner_id = ? AND is_archived = 0 AND status = 'aktivna' AND birth_year <= ?
        ORDER BY birth_year ASC`,
      [currentYear, ownerId, currentYear - OLD_QUEEN_YEARS]
    );

    // Matice sa prosečnom ocenom ispod 3
    const [lowQuality] = await pool.query(
      `SELECT q.id, q.queen_code, ROUND(AVG(qc.total_score), 2) AS avg_score
         FROM queens q
         JOIN queen_hive_assignments a ON a.queen_id = q.id
         JOIN queen_quality_checks qc ON qc.assignment_id = a.id
        WHERE q.owner_id = ? AND q.is_archived = 0
        GROUP BY q.id, q.queen_code
        HAVING AVG(qc.total_score) < 3
        ORDER BY avg_score ASC`,
      [ownerId]
    );

    // Aktivne matice bez skorašnje kontrole (nikad ili starije od 30 dana)
    const [noRecentCheck] = await pool.query(
      `SELECT q.id, q.queen_code, MAX(qc.check_date) AS last_check
         FROM queens q
         JOIN queen_hive_assignments a ON a.queen_id = q.id AND a.assignment_status = 'active'
         LEFT JOIN queen_quality_checks qc ON qc.assignment_id = a.id
        WHERE q.owner_id = ? AND q.is_archived = 0
        GROUP BY q.id, q.queen_code
        HAVING last_check IS NULL OR last_check < ?
        ORDER BY last_check ASC`,
      [ownerId, cutoff]
    );

    // Košnice bez aktivne matice
    const [hivesNoQueen] = await pool.query(
      `SELECT h.id, h.code, h.apiary_name
         FROM hive h
        WHERE h.owner_id = ? AND h.is_archived = 0
          AND NOT EXISTS (SELECT 1 FROM queen_hive_assignments a
                           WHERE a.hive_id = h.id AND a.assignment_status = 'active')
        ORDER BY h.code`,
      [ownerId]
    );

    res.json({
      old_queens: oldQueens,
      low_quality_queens: lowQuality,
      queens_without_recent_check: noRecentCheck,
      hives_without_queen: hivesNoQueen,
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Greška na serveru' });
  }
}

// GET /api/dashboard/quality-ranking — rang lista matica po prosečnoj oceni.
async function qualityRanking(req, res) {
  try {
    const ownerId = req.user.user_id;
    const [rows] = await pool.query(
      `SELECT q.id, q.queen_code, b.name AS breed_name,
              ROUND(AVG(qc.total_score), 2) AS avg_score, COUNT(qc.id) AS checks_count
         FROM queens q
         JOIN queen_breeds b ON b.id = q.breed_id
         JOIN queen_hive_assignments a ON a.queen_id = q.id
         JOIN queen_quality_checks qc ON qc.assignment_id = a.id
        WHERE q.owner_id = ? AND q.is_archived = 0
        GROUP BY q.id, q.queen_code, b.name
        ORDER BY avg_score DESC, checks_count DESC
        LIMIT 10`,
      [ownerId]
    );
    res.json({ ranking: rows });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Greška na serveru' });
  }
}

module.exports = { summary, warnings, qualityRanking };
