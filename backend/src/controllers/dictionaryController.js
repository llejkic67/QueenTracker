const { pool } = require('../config/db');

// Katalozi za padajuće menije — vraćaju SAMO aktivne stavke.
// (Admin može deaktivirati stavku; tada se više ne nudi u formama.)

// GET /api/dictionaries/hive-types
async function hiveTypes(req, res) {
  const [rows] = await pool.query(
    'SELECT id, name FROM hive_types WHERE is_active = 1 ORDER BY name'
  );
  res.json({ hive_types: rows });
}

// GET /api/dictionaries/queen-breeds
async function queenBreeds(req, res) {
  const [rows] = await pool.query(
    'SELECT id, name FROM queen_breeds WHERE is_active = 1 ORDER BY name'
  );
  res.json({ queen_breeds: rows });
}

module.exports = { hiveTypes, queenBreeds };
