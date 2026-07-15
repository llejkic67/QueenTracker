const express = require('express');
const router = express.Router();
const upload = require('../middleware/upload');
const { authMiddleware } = require('../middleware/auth');
const authController = require('../controllers/authController');

// Registracija — prima multipart/form-data zbog opcione slike profila.
// upload.single('profile_image') parsira sliku u req.file, a ostala polja u req.body.
router.post('/register', upload.single('profile_image'), authController.register);

// Prijava
router.post('/login', authController.login);

// Zaštićene rute — traže validan JWT (authMiddleware).
router.post('/logout', authMiddleware, authController.logout);
router.get('/me', authMiddleware, authController.me);

module.exports = router;
