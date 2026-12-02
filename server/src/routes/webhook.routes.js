const { Router } = require('express');
const rateLimit = require('express-rate-limit');
const { requireApiKey } = require('../middleware/apiKey.middleware');
const { receiveLead } = require('../controllers/webhook.controller');

const router = Router();

// This route is the only publicly reachable one, so it carries its own limit.
// Keyed by API key rather than IP: every submission from one WordPress site
// arrives from that server's single IP, so an IP limit would throttle a busy
// tenant while letting a spammer rotate addresses freely.
const webhookLimiter = rateLimit({
  windowMs: 60 * 1000,
  limit: 60,
  standardHeaders: true,
  legacyHeaders: false,
  keyGenerator: (req) => req.get('X-API-Key') || req.query.apiKey || req.ip,
  message: { error: 'Too many submissions, please retry shortly' },
});

// Async middleware needs the same next(err) forwarding as the controller.
const wrap = (fn) => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);

// Auth rejections happen before any WebhookEvent is written, so without this a
// submission refused at the door is indistinguishable from one that never
// arrived. Logs the attempt and its outcome — never the key itself.
function logAttempt(req, res, next) {
  const started = Date.now();
  const source = req.get('X-API-Key') ? 'header' : req.query.apiKey ? 'query' : 'none';

  res.on('finish', () => {
    console.log(
      `[webhook] ${res.statusCode} ${req.method} ${req.path} ` +
        `ip=${req.ip} key=${source} type=${req.get('content-type') || 'none'} ` +
        `ua="${req.get('user-agent') || '-'}" ${Date.now() - started}ms`
    );
  });

  next();
}

router.post('/leads', logAttempt, webhookLimiter, wrap(requireApiKey), wrap(receiveLead));

// A GET here is almost always someone pasting the URL into a browser to check
// it. Answer usefully instead of a bare 404 from the catch-all.
router.get('/leads', logAttempt, (req, res) => {
  res.status(405).json({
    error: 'This endpoint accepts POST only',
    hint: 'Configure your form plugin to POST here with the API key in an X-API-Key header or ?apiKey= parameter.',
  });
});

module.exports = router;
