const crypto = require('crypto');
const Client = require('../models/Client.model');
const { INGEST_STATUSES } = require('../models/Client.model');

// Inbound webhooks authenticate as a *tenant*, not as a user — a WordPress
// site has no JWT to present. The key identifies which client's lead list the
// submission belongs to, so this stands in for requireAuth + tenantScope on
// the ingestion route.
async function requireApiKey(req, res, next) {
  // Header is preferred, but most CF7 webhook plugins only expose a URL field
  // with no way to add headers, so the key is also accepted as ?apiKey= —
  // that puts it in access logs, which is the cost of supporting those plugins.
  // Coerced explicitly: a repeated ?apiKey= arrives as an array, which would
  // otherwise blow up in the Buffer comparison below.
  const raw = req.get('X-API-Key') || req.query.apiKey || '';
  const key = typeof raw === 'string' ? raw : '';
  if (!key) {
    return res.status(401).json({ error: 'Missing API key — send X-API-Key header or ?apiKey= query parameter' });
  }

  const client = await Client.findOne({ apiKey: key });

  // Compare after the lookup too: findOne already matched exactly, but doing
  // the constant-time check keeps the failure path indistinguishable from a
  // wrong-key path regardless of how the driver short-circuits.
  const matches =
    client &&
    crypto.timingSafeEqual(Buffer.from(client.apiKey), Buffer.from(key.padEnd(client.apiKey.length).slice(0, client.apiKey.length)));

  if (!matches) {
    return res.status(401).json({ error: 'Invalid API key' });
  }

  // Paused and suspended tenants keep a valid key but stop accepting leads,
  // so reactivating them is a status flip rather than a key rotation.
  if (!INGEST_STATUSES.includes(client.status)) {
    return res.status(403).json({ error: `Client is ${client.status}` });
  }

  req.client = client;
  next();
}

module.exports = { requireApiKey };
