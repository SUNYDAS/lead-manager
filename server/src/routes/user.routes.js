const { Router } = require('express');
const { requireAuth } = require('../middleware/auth.middleware');
const { requireRole } = require('../middleware/rbac.middleware');
const { createUser, getMe } = require('../controllers/user.controller');

const router = Router();

router.get('/me', requireAuth, getMe);
router.post('/', requireAuth, requireRole('AGENCY_ADMIN'), createUser);

module.exports = router;
