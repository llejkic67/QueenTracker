// Ubacuje realne DEMO podatke (za prikaz aplikacije / odbranu).
// Pravi demo pčelara sa košnicama, maticama, dodelama i kontrolama.
// Pokretanje (backend mora biti upaljen):  node scripts/seed-demo.js
// Bezbedno za ponovno pokretanje — prvo obriše postojeće demo podatke.
const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '..', '.env'), quiet: true });
const { pool } = require('../src/config/db');

const BASE = 'http://localhost:3001';
const DEMO = {
  username: 'pcelar',
  first_name: 'Marko',
  last_name: 'Pčelar',
  email: 'pcelar@queentracker.rs',
  password: 'Pcela123',
};

async function api(p, method = 'GET', body = null, token = null) {
  const res = await fetch(BASE + p, {
    method,
    headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) },
    body: body ? JSON.stringify(body) : undefined,
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(`${method} ${p} -> ${res.status}: ${data.message || ''}`);
  return data;
}

async function wipeDemo() {
  const [u] = await pool.query('SELECT id FROM users WHERE username = ?', [DEMO.username]);
  if (!u.length) return;
  const id = u[0].id;
  await pool.query('DELETE qc FROM queen_quality_checks qc JOIN queen_hive_assignments a ON a.id = qc.assignment_id JOIN queens q ON q.id = a.queen_id WHERE q.owner_id = ?', [id]);
  await pool.query('DELETE a FROM queen_hive_assignments a JOIN queens q ON q.id = a.queen_id WHERE q.owner_id = ?', [id]);
  await pool.query('DELETE FROM queens WHERE owner_id = ?', [id]);
  await pool.query('DELETE FROM hive WHERE owner_id = ?', [id]);
  await pool.query('DELETE FROM audit_log WHERE user_id = ?', [id]);
  await pool.query('DELETE FROM users WHERE id = ?', [id]);
  console.log('Obrisani stari demo podaci.');
}

const daysAgo = (n) => new Date(Date.now() - n * 86400000).toISOString().slice(0, 10);

async function main() {
  await wipeDemo();

  const { token } = await api('/api/auth/register', 'POST', DEMO);
  console.log(`Demo pčelar: ${DEMO.username} / ${DEMO.password}`);

  const types = (await api('/api/dictionaries/hive-types', 'GET', null, token)).hive_types;
  const breeds = (await api('/api/dictionaries/queen-breeds', 'GET', null, token)).queen_breeds;
  const type = (i) => types[i % types.length].id;
  const breed = (i) => breeds[i % breeds.length].id;

  const hives = {};
  for (const [code, ti, loc] of [['A01', 0, 'Fruška gora'], ['A02', 1, 'Fruška gora'], ['B01', 2, 'Vršački breg'], ['B02', 0, 'Vršački breg']]) {
    hives[code] = (await api('/api/hive', 'POST', { code, hive_type_id: type(ti), apiary_name: `Pčelinjak ${code[0]}`, location: loc }, token)).hive;
  }

  const queens = {};
  for (const [qc, yr, bi] of [['Q2026001', 2026, 0], ['Q2026002', 2026, 1], ['Q2024003', 2024, 0], ['Q2025004', 2025, 2]]) {
    queens[qc] = (await api('/api/queens', 'POST', { queen_code: qc, breed_id: breed(bi), birth_year: yr, origin: 'kupljena' }, token)).queen;
  }

  // B02 ostaje bez matice (da se vidi upozorenje na dashboard-u)
  const a1 = (await api('/api/queen-hive-assignments', 'POST', { queen_id: queens.Q2026001.id, hive_id: hives.A01.id, assigned_at: '2026-03-15' }, token)).assignment;
  const a2 = (await api('/api/queen-hive-assignments', 'POST', { queen_id: queens.Q2026002.id, hive_id: hives.A02.id, assigned_at: '2026-04-01' }, token)).assignment;
  const a3 = (await api('/api/queen-hive-assignments', 'POST', { queen_id: queens.Q2024003.id, hive_id: hives.B01.id, assigned_at: '2026-03-20' }, token)).assignment;

  // Q2026001 — odlična; Q2026002 — osrednja; Q2024003 — stara i loša
  await api('/api/queen-quality-checks', 'POST', { assignment_id: a1.id, check_date: daysAgo(20), queen_seen: true, eggs_seen: true, brood_score: 5, laying_score: 5, calmness_score: 4, productivity_score: 5, health_score: 5 }, token);
  await api('/api/queen-quality-checks', 'POST', { assignment_id: a1.id, check_date: daysAgo(5), queen_seen: true, eggs_seen: true, brood_score: 4, laying_score: 5, calmness_score: 4, productivity_score: 4, health_score: 5 }, token);
  await api('/api/queen-quality-checks', 'POST', { assignment_id: a2.id, check_date: daysAgo(3), queen_seen: true, eggs_seen: false, brood_score: 3, laying_score: 3, calmness_score: 3, productivity_score: 2, health_score: 3 }, token);
  await api('/api/queen-quality-checks', 'POST', { assignment_id: a3.id, check_date: daysAgo(2), queen_seen: false, eggs_seen: false, brood_score: 2, laying_score: 2, calmness_score: 2, productivity_score: 2, health_score: 1 }, token);

  console.log('Demo podaci ubačeni: 4 košnice (1 bez matice), 4 matice, 3 dodele, 4 kontrole.');
  await pool.end();
}

main().catch((e) => { console.error(e.message); process.exit(1); });
