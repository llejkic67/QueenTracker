// Express aplikacija: definiše middleware i rute.
// Namerno je odvojena od server.js (koji je samo pokreće) — tako se aplikacija
// može uvesti u testove bez stvarnog otvaranja porta.
const express = require('express');
const cors = require('cors');
const { testConnection } = require('./config/db');
const authRoutes = require('./routes/authRoutes');

const app = express();

// --- Middleware ---
app.use(cors());         // dozvoljava frontend-u (drugi port) da poziva ovaj API
app.use(express.json()); // parsira JSON telo zahteva u req.body

// --- Health-check ---
// Brza provera: radi li server i da li je baza dostupna.
app.get('/api/health', async (req, res) => {
  try {
    await testConnection();
    res.json({ status: 'ok', database: 'connected' });
  } catch (err) {
    res
      .status(500)
      .json({ status: 'error', database: 'disconnected', message: err.message });
  }
});

// --- Rute ---
app.use('/api/auth', authRoutes);
app.use('/api/dictionaries', require('./routes/dictionaryRoutes'));
app.use('/api/hive', require('./routes/hiveRoutes'));
app.use('/api/queens', require('./routes/queenRoutes'));
app.use('/api/queen-hive-assignments', require('./routes/assignmentRoutes'));
app.use('/api/queen-quality-checks', require('./routes/qualityRoutes'));
app.use('/api/dashboard', require('./routes/dashboardRoutes'));
app.use('/api/admin', require('./routes/adminRoutes'));

// --- Globalni error handler ---
// Poslednji "hvatač" grešaka koje rute proslede (npr. multer greška pri uploadu).
// Mora imati 4 argumenta da bi ga Express prepoznao kao error handler.
app.use((err, req, res, next) => {
  console.error('Greška:', err.message);
  res.status(err.statusCode || 400).json({ message: err.message || 'Greška na serveru' });
});

module.exports = app;
