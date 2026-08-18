// Ubacuje bogate DEMO podatke za prikaz aplikacije / odbranu.
// Pokriva: sve tipove preporuka, premeštanje matice (istorija dodela),
// sva dashboard upozorenja, različite statuse matica i DRUGOG pčelara
// (radi demonstracije da korisnik ne vidi tuđe podatke).
//
// Pokretanje (backend mora biti upaljen):  node scripts/seed-demo.js
// Bezbedno za ponovno pokretanje — prvo obriše postojeće demo podatke.
const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '..', '.env'), quiet: true });
const { pool } = require('../src/config/db');

const BASE = 'http://localhost:3001';
const DEMO_USERNAMES = ['pcelar', 'pcelar2'];

async function api(p, method = 'GET', body = null, token = null) {
  const res = await fetch(BASE + p, {
    method,
    headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) },
    body: body ? JSON.stringify(body) : undefined,
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(`${method} ${p} -> ${res.status}: ${data.message || JSON.stringify(data)}`);
  return data;
}

async function wipeUser(username) {
  const [u] = await pool.query('SELECT id FROM users WHERE username = ?', [username]);
  if (!u.length) return;
  const id = u[0].id;
  await pool.query('DELETE qc FROM queen_quality_checks qc JOIN queen_hive_assignments a ON a.id = qc.assignment_id JOIN queens q ON q.id = a.queen_id WHERE q.owner_id = ?', [id]);
  await pool.query('DELETE a FROM queen_hive_assignments a JOIN queens q ON q.id = a.queen_id WHERE q.owner_id = ?', [id]);
  await pool.query('DELETE FROM queens WHERE owner_id = ?', [id]);
  await pool.query('DELETE FROM hive WHERE owner_id = ?', [id]);
  await pool.query('DELETE FROM audit_log WHERE user_id = ?', [id]);
  await pool.query('DELETE FROM users WHERE id = ?', [id]);
}

const daysAgo = (n) => new Date(Date.now() - n * 86400000).toISOString().slice(0, 10);

async function register(user) {
  const { token } = await api('/api/auth/register', 'POST', user);
  return token;
}

async function main() {
  for (const u of DEMO_USERNAMES) await wipeUser(u);

  // ===== Glavni pčelar =====
  const token = await register({ username: 'pcelar', first_name: 'Marko', last_name: 'Pčelar', email: 'pcelar@queentracker.rs', password: 'Pcela123' });
  const breeds = (await api('/api/dictionaries/queen-breeds', 'GET', null, token)).queen_breeds;
  const types = (await api('/api/dictionaries/hive-types', 'GET', null, token)).hive_types;
  const breed = (i) => breeds[i % breeds.length].id;
  const type = (i) => types[i % types.length].id;

  const hive = {};
  for (const [code, ti, loc] of [['A01', 0, 'Fruška gora'], ['A02', 1, 'Fruška gora'], ['A03', 2, 'Fruška gora'], ['B01', 0, 'Vršački breg'], ['B02', 4, 'Vršački breg']]) {
    hive[code] = (await api('/api/hive', 'POST', { code, hive_type_id: type(ti), apiary_name: `Pčelinjak ${code[0]}`, location: loc }, token)).hive;
  }

  const queen = {};
  const mkQueen = (code, year, bi, origin, status) =>
    api('/api/queens', 'POST', { queen_code: code, breed_id: breed(bi), birth_year: year, origin, status }, token).then((r) => (queen[code] = r.queen));
  await mkQueen('Q2026001', 2026, 0, 'kupljena', 'aktivna');       // odlična
  await mkQueen('Q2026002', 2026, 1, 'rojena', 'aktivna');          // osrednja -> zameniti
  await mkQueen('Q2024003', 2024, 2, 'selekcionisana', 'aktivna');  // stara + loša
  await mkQueen('Q2022004', 2022, 0, 'nepoznato', 'aktivna');       // veoma stara, premeštena
  await mkQueen('Q2026006', 2026, 0, 'rojena', 'aktivna');          // premeštena, sad slobodna
  await mkQueen('Q2025005', 2025, 3, 'kupljena', 'prodata');        // prodata (nije aktivna)
  await mkQueen('Q2023007', 2023, 1, 'kupljena', 'uginula');        // uginula

  // Aktivne dodele
  const asg = {};
  asg.q1 = (await api('/api/queen-hive-assignments', 'POST', { queen_id: queen.Q2026001.id, hive_id: hive.A01.id, assigned_at: '2026-03-15' }, token)).assignment;
  asg.q2 = (await api('/api/queen-hive-assignments', 'POST', { queen_id: queen.Q2026002.id, hive_id: hive.A02.id, assigned_at: '2026-04-01' }, token)).assignment;
  asg.q3 = (await api('/api/queen-hive-assignments', 'POST', { queen_id: queen.Q2024003.id, hive_id: hive.B01.id, assigned_at: '2026-03-20' }, token)).assignment;

  // Premeštanje: Q2026006 je bila u A03 (sa kontrolom), pa je dodela ZATVORENA,
  // a zatim je Q2022004 dodeljena u A03 -> A03 ima istoriju od 2 matice.
  const asgOld = (await api('/api/queen-hive-assignments', 'POST', { queen_id: queen.Q2026006.id, hive_id: hive.A03.id, assigned_at: '2026-02-01' }, token)).assignment;
  await api('/api/queen-quality-checks', 'POST', { assignment_id: asgOld.id, check_date: daysAgo(70), queen_seen: true, eggs_seen: true, brood_score: 3, laying_score: 3, calmness_score: 3, productivity_score: 3, health_score: 4 }, token); // 3.2 -> pratiti
  await api(`/api/queen-hive-assignments/${asgOld.id}/end`, 'PUT', { ended_at: '2026-04-15' }, token);
  asg.q4 = (await api('/api/queen-hive-assignments', 'POST', { queen_id: queen.Q2022004.id, hive_id: hive.A03.id, assigned_at: '2026-04-15' }, token)).assignment;

  // Kontrole — pokrivaju SVE tipove preporuka
  // Q2026001: 4.6 pa 4.4 -> zadrzati (skorašnje)
  await api('/api/queen-quality-checks', 'POST', { assignment_id: asg.q1.id, check_date: '2026-06-25', queen_seen: true, eggs_seen: true, brood_score: 4, laying_score: 5, calmness_score: 4, productivity_score: 5, health_score: 5 }, token);
  await api('/api/queen-quality-checks', 'POST', { assignment_id: asg.q1.id, check_date: daysAgo(6), queen_seen: true, eggs_seen: true, brood_score: 4, laying_score: 5, calmness_score: 4, productivity_score: 4, health_score: 5 }, token);
  // Q2026002: 2.8 -> zameniti (nisko -> upozorenje)
  await api('/api/queen-quality-checks', 'POST', { assignment_id: asg.q2.id, check_date: daysAgo(4), queen_seen: true, eggs_seen: false, brood_score: 3, laying_score: 3, calmness_score: 3, productivity_score: 2, health_score: 3 }, token);
  // Q2024003: 1.6 -> hitno_zameniti, pa novija sa matica NIJE viđena -> dodati
  await api('/api/queen-quality-checks', 'POST', { assignment_id: asg.q3.id, check_date: daysAgo(30), queen_seen: true, eggs_seen: false, brood_score: 2, laying_score: 2, calmness_score: 1, productivity_score: 1, health_score: 2 }, token);
  await api('/api/queen-quality-checks', 'POST', { assignment_id: asg.q3.id, check_date: daysAgo(4), queen_seen: false, eggs_seen: false, brood_score: 1, laying_score: 1, calmness_score: 1, productivity_score: 1, health_score: 1 }, token);
  // Q2022004: 3.2 -> pratiti, ali kontrola od pre 45 dana -> upozorenje "bez skorašnje kontrole"
  await api('/api/queen-quality-checks', 'POST', { assignment_id: asg.q4.id, check_date: daysAgo(45), queen_seen: true, eggs_seen: true, brood_score: 3, laying_score: 3, calmness_score: 4, productivity_score: 3, health_score: 3 }, token);

  // ===== Drugi pčelar (za demonstraciju vlasništva) =====
  const token2 = await register({ username: 'pcelar2', first_name: 'Jovana', last_name: 'Medić', email: 'jovana@queentracker.rs', password: 'Pcela123' });
  const c01 = (await api('/api/hive', 'POST', { code: 'C01', hive_type_id: type(0), apiary_name: 'Pčelinjak C', location: 'Zlatibor' }, token2)).hive;
  const jq = (await api('/api/queens', 'POST', { queen_code: 'Q2026020', breed_id: breed(0), birth_year: 2026, origin: 'rojena' }, token2)).queen;
  const jasg = (await api('/api/queen-hive-assignments', 'POST', { queen_id: jq.id, hive_id: c01.id, assigned_at: '2026-04-10' }, token2)).assignment;
  await api('/api/queen-quality-checks', 'POST', { assignment_id: jasg.id, check_date: daysAgo(3), queen_seen: true, eggs_seen: true, brood_score: 4, laying_score: 4, calmness_score: 4, productivity_score: 4, health_score: 4 }, token2);

  console.log('Demo podaci ubačeni:');
  console.log('  pcelar  / Pcela123  -> 5 košnica (1 bez matice), 7 matica, premeštanje sa istorijom, sve preporuke, sva upozorenja');
  console.log('  pcelar2 / Pcela123  -> 1 košnica, 1 matica (za prikaz vlasništva)');
  console.log('  admin   / Admin123  -> administrator');
  await pool.end();
}

main().catch((e) => { console.error(e.message); process.exit(1); });
