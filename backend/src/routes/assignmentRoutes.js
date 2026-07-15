const express = require('express');
const router = express.Router();
const { authMiddleware } = require('../middleware/auth');
const c = require('../controllers/assignmentController');

router.use(authMiddleware);

router.get('/', c.list);
router.get('/queen/:queenId', c.byQueen);
router.get('/hive/:hiveId', c.byHive);
router.post('/', c.create);
router.put('/:id/end', c.end);

module.exports = router;
