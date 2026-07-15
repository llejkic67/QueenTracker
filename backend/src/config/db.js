// Konekcija na MySQL bazu preko mysql2 connection pool-a.
//
// Pool drži skup već otvorenih konekcija i reciklira ih između zahteva.
// To je znatno brže i stabilnije od otvaranja nove konekcije za svaki upit,
// a i štiti bazu od preopterećenja (connectionLimit ograničava broj konekcija).
const path = require('path');
const mysql = require('mysql2/promise');
// Učitaj .env po apsolutnoj putanji (backend/.env), da radi bez obzira
// odakle je proces pokrenut (npm run dev, test skripta, itd.).
require('dotenv').config({ path: path.join(__dirname, '..', '..', '.env'), quiet: true });

const pool = mysql.createPool({
  host: process.env.DB_HOST,
  port: Number(process.env.DB_PORT),
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  database: process.env.DB_NAME,
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0,
  dateStrings: true, // DATE se vraća kao 'YYYY-MM-DD' string (bez zabune sa vremenskim zonama)
});

// Uzme jednu konekciju iz pool-a i pokuša trivijalan upit.
// Ako baza ne odgovara, baciće grešku (koju hvata health-check ruta).
async function testConnection() {
  const conn = await pool.getConnection();
  try {
    await conn.query('SELECT 1');
  } finally {
    conn.release(); // konekcija se VRAĆA u pool, ne zatvara se
  }
}

module.exports = { pool, testConnection };
