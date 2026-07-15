// Serverska validacija — DRUGI sloj troslojne validacije
// (klijent u React-u je prvi, ograničenja u bazi su treći).
// Svaka funkcija vraća objekat grešaka; prazan objekat znači "sve je u redu".

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function validateRegister({ username, first_name, last_name, email, password }) {
  const errors = {};

  if (!username || username.trim().length < 3 || username.length > 40) {
    errors.username = 'Korisničko ime nije validno (3–40 karaktera)';
  }
  if (!first_name || !first_name.trim()) {
    errors.first_name = 'Ime je obavezno';
  }
  if (!last_name || !last_name.trim()) {
    errors.last_name = 'Prezime je obavezno';
  }
  if (!email || !EMAIL_RE.test(email)) {
    errors.email = 'Email nije validan';
  }
  // Lozinka: min 8 karaktera, bar jedno veliko slovo i bar jedan broj.
  if (!password || password.length < 8 || !/[A-Z]/.test(password) || !/[0-9]/.test(password)) {
    errors.password = 'Lozinka ne ispunjava uslove (min 8 karaktera, veliko slovo i broj)';
  }

  return errors;
}

function validateLogin({ identifier, password }) {
  const errors = {};
  if (!identifier || !identifier.trim()) {
    errors.identifier = 'Unesite korisničko ime ili email';
  }
  if (!password) {
    errors.password = 'Unesite lozinku';
  }
  return errors;
}

function validateHive({ code, hive_type_id, apiary_name }) {
  const errors = {};
  if (!code || !code.trim()) {
    errors.code = 'Oznaka košnice je obavezna';
  } else if (code.trim().length > 20) {
    errors.code = 'Oznaka košnice je predugačka (max 20)';
  }
  if (!hive_type_id) {
    errors.hive_type_id = 'Izaberite tip košnice';
  }
  if (!apiary_name || !apiary_name.trim()) {
    errors.apiary_name = 'Naziv pčelinjaka je obavezan';
  } else if (apiary_name.trim().length > 80) {
    errors.apiary_name = 'Naziv pčelinjaka je predugačak (max 80)';
  }
  return errors;
}

function validateQueen({ queen_code, breed_id, birth_year, marking_color, origin, status }, currentYear) {
  const errors = {};

  if (!queen_code || !queen_code.trim()) {
    errors.queen_code = 'Oznaka matice je obavezna';
  } else if (!/^Q\d{4}\d+$/i.test(queen_code.trim())) {
    errors.queen_code = 'Oznaka mora pratiti format QGODINABROJ (npr. Q2026001)';
  }
  if (!breed_id) {
    errors.breed_id = 'Izaberite rasu matice';
  }
  const year = Number(birth_year);
  if (!year || year < 2000 || year > currentYear) {
    errors.birth_year = `Unesite validnu godinu matice (2000–${currentYear})`;
  }
  const colors = ['bela', 'zuta', 'crvena', 'zelena', 'plava', 'neoznacena'];
  if (marking_color && !colors.includes(marking_color)) {
    errors.marking_color = 'Boja oznake nije validna';
  }
  const origins = ['kupljena', 'rojena', 'selekcionisana', 'nepoznato'];
  if (origin && !origins.includes(origin)) {
    errors.origin = 'Poreklo nije validno';
  }
  const statuses = ['aktivna', 'uginula', 'prodata'];
  if (status && !statuses.includes(status)) {
    errors.status = 'Status matice nije validan';
  }
  return errors;
}

function validateQualityCheck(
  { check_date, brood_score, laying_score, calmness_score, productivity_score, health_score, note },
  todayStr
) {
  const errors = {};

  if (!check_date) {
    errors.check_date = 'Datum kontrole je obavezan';
  } else if (check_date > todayStr) {
    // Datumi su 'YYYY-MM-DD' — poređenje po stringu = poređenje po datumu.
    errors.check_date = 'Datum kontrole ne sme biti u budućnosti';
  }

  const scores = { brood_score, laying_score, calmness_score, productivity_score, health_score };
  for (const [key, value] of Object.entries(scores)) {
    const n = Number(value);
    if (!Number.isInteger(n) || n < 1 || n > 5) {
      errors[key] = 'Ocena mora biti ceo broj od 1 do 5';
    }
  }

  if (note && note.length > 2000) {
    errors.note = 'Napomena je predugačka (max 2000)';
  }
  return errors;
}

module.exports = {
  validateRegister,
  validateLogin,
  validateHive,
  validateQueen,
  validateQualityCheck,
};
