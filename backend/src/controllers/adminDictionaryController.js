const { pool } = require('../config/db');
const { logAudit } = require('../utils/audit');

// Fabrika CRUD funkcija za katalog.
// NAPOMENA: `table` je UVEK hardkodirana konstanta ('hive_types' ili 'queen_breeds'),
// nikada korisnički unos — zato je bezbedno u imenu tabele (nema SQL injection).
function catalogController(table, entity) {
  return {
    // GET — sve stavke (i aktivne i neaktivne; admin vidi ceo katalog)
    list: async (req, res) => {
      try {
        const [rows] = await pool.query(`SELECT id, name, is_active FROM ${table} ORDER BY name`);
        res.json({ items: rows });
      } catch (err) {
        console.error(err);
        res.status(500).json({ message: 'Greška na serveru' });
      }
    },

    // POST — dodavanje nove stavke
    create: async (req, res) => {
      try {
        const { name } = req.body;
        if (!name || !name.trim()) return res.status(400).json({ message: 'Naziv je obavezan' });
        try {
          const [r] = await pool.query(`INSERT INTO ${table} (name) VALUES (?)`, [name.trim()]);
          await logAudit({ userId: req.user.user_id, action: `create_${entity}`, entityType: entity, entityId: r.insertId, ip: req.ip });
          res.status(201).json({ id: r.insertId, name: name.trim(), is_active: true });
        } catch (e) {
          if (e.code === 'ER_DUP_ENTRY') return res.status(409).json({ message: 'Naziv već postoji' });
          throw e;
        }
      } catch (err) {
        console.error(err);
        res.status(500).json({ message: 'Greška na serveru' });
      }
    },

    // PUT — izmena naziva i/ili aktivnosti
    update: async (req, res) => {
      try {
        const { name, is_active } = req.body;
        if (!name || !name.trim()) return res.status(400).json({ message: 'Naziv je obavezan' });
        try {
          const [r] = await pool.query(
            `UPDATE ${table} SET name = ?, is_active = ? WHERE id = ?`,
            [name.trim(), is_active === false ? 0 : 1, req.params.id]
          );
          if (!r.affectedRows) return res.status(404).json({ message: 'Stavka ne postoji' });
          await logAudit({ userId: req.user.user_id, action: `update_${entity}`, entityType: entity, entityId: Number(req.params.id), ip: req.ip });
          res.json({ message: 'Sačuvano' });
        } catch (e) {
          if (e.code === 'ER_DUP_ENTRY') return res.status(409).json({ message: 'Naziv već postoji' });
          throw e;
        }
      } catch (err) {
        console.error(err);
        res.status(500).json({ message: 'Greška na serveru' });
      }
    },

    // DELETE — deaktiviranje (katalog se ne briše fizički jer na njega pokazuju košnice/matice)
    deactivate: async (req, res) => {
      try {
        const [r] = await pool.query(`UPDATE ${table} SET is_active = 0 WHERE id = ?`, [req.params.id]);
        if (!r.affectedRows) return res.status(404).json({ message: 'Stavka ne postoji' });
        await logAudit({ userId: req.user.user_id, action: `deactivate_${entity}`, entityType: entity, entityId: Number(req.params.id), ip: req.ip });
        res.json({ message: 'Stavka je deaktivirana' });
      } catch (err) {
        console.error(err);
        res.status(500).json({ message: 'Greška na serveru' });
      }
    },
  };
}

module.exports = {
  hiveTypes: catalogController('hive_types', 'hive_type'),
  queenBreeds: catalogController('queen_breeds', 'queen_breed'),
};
