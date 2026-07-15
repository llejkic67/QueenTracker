const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const { pool } = require('../config/db');
const { validateRegister, validateLogin } = require('../utils/validation');
const { logAudit } = require('../utils/audit');

const SALT_ROUNDS = 10;

// Pravi potpisan JWT sa osnovnim podacima korisnika.
// U token stavljamo SAMO ono što je bezbedno i potrebno (nikad lozinku).
function signToken(user) {
  return jwt.sign(
    { user_id: user.id, username: user.username, role: user.role },
    process.env.JWT_SECRET,
    { expiresIn: process.env.JWT_EXPIRES_IN || '7d' }
  );
}

// Priprema korisnika za slanje klijentu: izbacuje hash lozinke,
// a sliku (Buffer iz baze) pretvara u data URL koji frontend može direktno da prikaže.
function publicUser(u) {
  return {
    id: u.id,
    username: u.username,
    first_name: u.first_name,
    last_name: u.last_name,
    email: u.email,
    role: u.role,
    is_active: !!u.is_active,
    created_at: u.created_at,
    profile_image:
      u.profile_image && u.profile_image_type
        ? `data:${u.profile_image_type};base64,${u.profile_image.toString('base64')}`
        : null,
  };
}

// POST /api/auth/register  (multipart/form-data zbog opcione slike)
async function register(req, res) {
  try {
    const { username, first_name, last_name, email, password } = req.body;

    const errors = validateRegister({ username, first_name, last_name, email, password });
    if (Object.keys(errors).length > 0) {
      return res.status(400).json({ message: 'Validacija nije prošla', errors });
    }

    // Jedinstvenost korisničkog imena i email-a (uz UNIQUE u bazi kao sigurnosnu mrežu).
    const [existing] = await pool.query(
      'SELECT id, username FROM users WHERE username = ? OR email = ? LIMIT 1',
      [username, email]
    );
    if (existing.length > 0) {
      const msg = existing[0].username === username ? 'Korisničko ime nije validno' : 'Email je već zauzet';
      return res.status(409).json({ message: msg });
    }

    // Lozinka se NIKAD ne čuva u čistom obliku — čuvamo bcrypt hash.
    const password_hash = await bcrypt.hash(password, SALT_ROUNDS);

    const image = req.file ? req.file.buffer : null;
    const imageType = req.file ? req.file.mimetype : null;

    const [result] = await pool.query(
      `INSERT INTO users (username, first_name, last_name, email, password_hash, profile_image, profile_image_type)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [username, first_name, last_name, email, password_hash, image, imageType]
    );

    const [rows] = await pool.query('SELECT * FROM users WHERE id = ?', [result.insertId]);
    const user = rows[0];

    await logAudit({ userId: user.id, action: 'register', ip: req.ip });

    // Odmah vraćamo token (auto-prijava nakon registracije).
    res.status(201).json({ token: signToken(user), user: publicUser(user) });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Greška na serveru' });
  }
}

// POST /api/auth/login
async function login(req, res) {
  try {
    const { identifier, password } = req.body; // identifier = korisničko ime ILI email

    const errors = validateLogin({ identifier, password });
    if (Object.keys(errors).length > 0) {
      return res.status(400).json({ message: 'Validacija nije prošla', errors });
    }

    const [rows] = await pool.query(
      'SELECT * FROM users WHERE username = ? OR email = ? LIMIT 1',
      [identifier, identifier]
    );
    const user = rows[0];

    // Namerno ista poruka za "ne postoji" i "pogrešna lozinka" — ne odajemo napadaču
    // da li korisničko ime postoji.
    if (!user) {
      return res.status(401).json({ message: 'Pogrešno korisničko ime ili lozinka' });
    }
    if (!user.is_active) {
      return res.status(403).json({ message: 'Nalog je deaktiviran' });
    }

    const match = await bcrypt.compare(password, user.password_hash);
    if (!match) {
      return res.status(401).json({ message: 'Pogrešno korisničko ime ili lozinka' });
    }

    await logAudit({ userId: user.id, action: 'login', ip: req.ip });

    res.json({ token: signToken(user), user: publicUser(user) });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Greška na serveru' });
  }
}

// POST /api/auth/logout  (zaštićeno) — JWT je "stateless", pa odjavu belezimo u audit log.
async function logout(req, res) {
  await logAudit({ userId: req.user.user_id, action: 'logout', ip: req.ip });
  res.json({ message: 'Uspešno ste se odjavili' });
}

// GET /api/auth/me  (zaštićeno) — vraća sveže podatke prijavljenog korisnika.
async function me(req, res) {
  const [rows] = await pool.query('SELECT * FROM users WHERE id = ?', [req.user.user_id]);
  if (rows.length === 0) {
    return res.status(404).json({ message: 'Korisnik ne postoji' });
  }
  res.json({ user: publicUser(rows[0]) });
}

module.exports = { register, login, logout, me };
