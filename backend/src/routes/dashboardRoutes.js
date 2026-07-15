const express = require('express');
const router = express.Router();
const { authMiddleware } = require('../middleware/auth');
const c = require('../controllers/dashboardController');

router.use(authMiddleware);

router.get('/summary', c.summary);
router.get('/warnings', c.warnings);
router.get('/quality-ranking', c.qualityRanking);

module.exports = router;
