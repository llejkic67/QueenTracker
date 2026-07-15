const express = require('express');
const router = express.Router();
const { authMiddleware, requireAdmin } = require('../middleware/auth');
const admin = require('../controllers/adminController');
const { hiveTypes, queenBreeds } = require('../controllers/adminDictionaryController');

// SVE admin rute traže prijavu I admin ulogu (blokada i na backendu, ne samo na frontu).
router.use(authMiddleware, requireAdmin);

// Korisnici
router.get('/users', admin.listUsers);
router.get('/users/:id', admin.userDetails);
router.put('/users/:id/role', admin.changeRole);
router.put('/users/:id/status', admin.changeStatus);

// Katalog: tipovi košnica
router.get('/dictionaries/hive-types', hiveTypes.list);
router.post('/dictionaries/hive-types', hiveTypes.create);
router.put('/dictionaries/hive-types/:id', hiveTypes.update);
router.delete('/dictionaries/hive-types/:id', hiveTypes.deactivate);

// Katalog: rase matica
router.get('/dictionaries/queen-breeds', queenBreeds.list);
router.post('/dictionaries/queen-breeds', queenBreeds.create);
router.put('/dictionaries/queen-breeds/:id', queenBreeds.update);
router.delete('/dictionaries/queen-breeds/:id', queenBreeds.deactivate);

// Statistika i evidencija aktivnosti
router.get('/stats', admin.stats);
router.get('/audit-log', admin.auditLog);

module.exports = router;
