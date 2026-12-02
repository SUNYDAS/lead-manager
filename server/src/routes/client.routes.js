const { Router } = require('express');
const rateLimit = require('express-rate-limit');
const { requireAuth } = require('../middleware/auth.middleware');
const { requireRole } = require('../middleware/rbac.middleware');
const {
  createClient,
  listClients,
  getClient,
  verifyAccessKey,
  setAccessKey,
  revealApiKey,
  regenerateApiKey,
  setClientStatus,
  deleteClient,
} = require('../controllers/client.controller');
const {
  getClientOverview,
  listClientUsers,
  resetUserPassword,
  listClientWebhookEvents,
  listClientActivity,
  listClientAudit,
} = require('../controllers/clientDetail.controller');
const { getClientOnboarding } = require('../controllers/onboarding.controller');
const { startViewAs } = require('../controllers/viewAs.controller');

const router = Router();

// An access key is a short admin-chosen passphrase, so it is far more
// guessable than the 256-bit API key it protects. These routes are already
// behind an admin JWT; the limiter is what stops a hijacked admin session from
// grinding through candidates. Successful attempts don't count against it.
const accessKeyLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 20,
  skipSuccessfulRequests: true,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Too many access key attempts, please try again later' },
});

// Express 4 doesn't route a rejected promise to the error handler on its own,
// so an async handler that throws would otherwise take the process down with it.
const wrap = (fn) => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);

// Agency Admin master panel — clients are only ever managed by the agency.
router.use(requireAuth, requireRole('AGENCY_ADMIN'));

router.post('/', wrap(createClient));
router.get('/', wrap(listClients));
router.get('/:id', wrap(getClient));

router.post('/:id/access-key', wrap(setAccessKey));
router.post('/:id/access-key/verify', accessKeyLimiter, wrap(verifyAccessKey));
router.post('/:id/api-key/reveal', accessKeyLimiter, wrap(revealApiKey));
router.post('/:id/api-key/regenerate', accessKeyLimiter, wrap(regenerateApiKey));
router.patch('/:id/status', accessKeyLimiter, wrap(setClientStatus));
router.delete('/:id', accessKeyLimiter, wrap(deleteClient));

// Client detail tabs. Reaching the page at all costs an access key (verified
// above), so these reads are admin-authenticated rather than re-gated —
// nothing here returns the API key or any other secret.
router.get('/:id/overview', wrap(getClientOverview));
router.get('/:id/users', wrap(listClientUsers));
router.get('/:id/webhook-events', wrap(listClientWebhookEvents));
router.get('/:id/activity', wrap(listClientActivity));
router.get('/:id/audit', wrap(listClientAudit));
router.get('/:id/onboarding', wrap(getClientOnboarding));

// Writes stay gated, this one doubly so: it hands back a usable password.
router.post('/:id/users/:userId/reset-password', accessKeyLimiter, wrap(resetUserPassword));

// Impersonation: gated like any other sensitive action, and always audited.
router.post('/:id/view-as', accessKeyLimiter, wrap(startViewAs));

module.exports = router;
