const express = require('express');
const router = express.Router();
const { authMiddleware } = require('../middleware/auth');
const c = require('../controllers/hiveController');

// Sve rute za košnice traže prijavu (vlasništvo se proverava u kontroleru).
router.use(authMiddleware);

router.get('/', c.list);
router.get('/:id', c.details);
router.post('/', c.create);
router.put('/:id', c.update);
router.delete('/:id', c.archive);

module.exports = router;
