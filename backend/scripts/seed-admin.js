// Kreira administratorski nalog ako već ne postoji.
// Pokretanje:  node scripts/seed-admin.js
// Lozinku možeš zadati preko ADMIN_PASSWORD u .env; podrazumevano je 'Admin123'.
const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '..', '.env'), quiet: true });
const bcrypt = require('bcrypt');
const { pool } = require('../src/config/db');

const ADMIN = {
  username: 'admin',
  first_name: 'Administrator',
  last_name: 'Sistema',
  email: 'admin@queentracker.rs',
  password: process.env.ADMIN_PASSWORD || 'Admin123',
};

async function main() {
  const [rows] = await pool.query(
    'SELECT id FROM users WHERE username = ? OR email = ?',
    [ADMIN.username, ADMIN.email]
  );

  if (rows.length > 0) {
    console.log(`Admin već postoji (id ${rows[0].id}).`);
  } else {
    const hash = await bcrypt.hash(ADMIN.password, 10);
    const [res] = await pool.query(
      `INSERT INTO users (username, first_name, last_name, email, password_hash, role)
       VALUES (?, ?, ?, ?, ?, 'admin')`,
      [ADMIN.username, ADMIN.first_name, ADMIN.last_name, ADMIN.email, hash]
    );
    console.log(`Admin kreiran (id ${res.insertId}). Prijava: ${ADMIN.username} / ${ADMIN.password}`);
  }
  await pool.end();
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
