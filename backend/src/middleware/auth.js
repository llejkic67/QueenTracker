const jwt = require('jsonwebtoken');

// Proverava JWT iz zaglavlja "Authorization: Bearer <token>".
// Ako je token validan, dekodovane podatke stavlja u req.user i pušta dalje;
// u suprotnom vraća 401. Ovo je "brava" na zaštićenim rutama.
function authMiddleware(req, res, next) {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : null;

  if (!token) {
    return res.status(401).json({ message: 'Niste prijavljeni' });
  }

  try {
    const payload = jwt.verify(token, process.env.JWT_SECRET);
    req.user = payload; // { user_id, username, role }
    next();
  } catch (err) {
    return res.status(401).json({ message: 'Token nije validan ili je istekao' });
  }
}

// Dozvoljava pristup samo administratorima. Koristi se POSLE authMiddleware,
// jer se oslanja na req.user koji authMiddleware postavlja.
function requireAdmin(req, res, next) {
  if (!req.user || req.user.role !== 'admin') {
    return res.status(403).json({ message: 'Nemate dozvolu za ovu akciju' });
  }
  next();
}

module.exports = { authMiddleware, requireAdmin };
