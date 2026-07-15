const express = require('express');
const router = express.Router();
const { authMiddleware } = require('../middleware/auth');
const c = require('../controllers/dictionaryController');

// Katalozi su dostupni svakom prijavljenom korisniku (za padajuće menije u formama).
router.use(authMiddleware);

router.get('/hive-types', c.hiveTypes);
router.get('/queen-breeds', c.queenBreeds);

module.exports = router;
