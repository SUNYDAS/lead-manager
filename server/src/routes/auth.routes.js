const { Router } = require('express');
const rateLimit = require('express-rate-limit');
const { login, refresh, logout } = require('../controllers/auth.controller');
const { endViewAs } = require('../controllers/viewAs.controller');

const router = Router();

// Login is the one unauthenticated route an attacker can grind against, so it
// gets a far tighter budget than the API as a whole. Successful logins don't
// count toward it — only a wrong password should push a caller toward the cap.
const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  skipSuccessfulRequests: true,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Too many login attempts, please try again later' },
});

router.post('/login', loginLimiter, login);
router.post('/refresh', refresh);
router.post('/logout', logout);

// Deliberately unauthenticated middleware-wise: it reads and validates the
// impersonation token itself, because requireAuth refuses every non-GET from
// an impersonated session — including this one.
router.post('/view-as/end', (req, res, next) => Promise.resolve(endViewAs(req, res)).catch(next));

module.exports = router;
