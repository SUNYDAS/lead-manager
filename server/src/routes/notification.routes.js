const { Router } = require('express');
const { requireAuth } = require('../middleware/auth.middleware');
const { tenantScope } = require('../middleware/tenantScope.middleware');
const { listNotifications } = require('../controllers/notification.controller');

const router = Router();

router.get('/', requireAuth, tenantScope, listNotifications);

module.exports = router;
