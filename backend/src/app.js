// Express aplikacija: definiše middleware i rute.
// Namerno je odvojena od server.js (koji je samo pokreće) — tako se aplikacija
// može uvesti u testove bez stvarnog otvaranja porta.
const express = require('express');
const cors = require('cors');
const { testConnection } = require('./config/db');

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

module.exports = app;
