const express = require('express');
const router = express.Router();
const { authMiddleware } = require('../middleware/auth');
const c = require('../controllers/qualityController');

router.use(authMiddleware);

router.get('/', c.list);
// "/assignment/:id" mora biti PRE "/:id" da ga Express ne pomeša sa detaljima.
router.get('/assignment/:assignmentId', c.byAssignment);
router.get('/:id', c.details);
router.post('/', c.create);
router.put('/:id', c.update);
router.delete('/:id', c.remove);

module.exports = router;
