const { Router } = require('express');
const { requireAuth } = require('../middleware/auth.middleware');
const { tenantScope } = require('../middleware/tenantScope.middleware');
const {
  listLeads,
  getLead,
  getLeadStats,
  exportLeadsCsv,
  updateLeadStatus,
  updateFollowUp,
} = require('../controllers/lead.controller');
const { listActivities, createNote } = require('../controllers/activity.controller');
const {
  getLeadDuplicates,
  bulkUpdateStatus,
  bulkDeleteLeads,
} = require('../controllers/leadBulk.controller');

const router = Router();

// Express 4 doesn't route a rejected promise to the error handler on its own.
const wrap = (fn) => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);

router.use(requireAuth, tenantScope);

// Static sub-paths must be registered before the /:id catch-all.
router.get('/stats', wrap(getLeadStats));
router.get('/export', wrap(exportLeadsCsv));

// Bulk routes are static paths and must be registered before /:id.
router.patch('/bulk/status', wrap(bulkUpdateStatus));
router.post('/bulk/delete', wrap(bulkDeleteLeads));

router.get('/', wrap(listLeads));
router.get('/:id', wrap(getLead));
router.get('/:id/duplicates', wrap(getLeadDuplicates));
router.patch('/:id/status', wrap(updateLeadStatus));
router.patch('/:id/follow-up', wrap(updateFollowUp));
router.get('/:id/activities', wrap(listActivities));
router.post('/:id/activities', wrap(createNote));

module.exports = router;
