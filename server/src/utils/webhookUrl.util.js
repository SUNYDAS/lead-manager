// The path form plugins actually post to. Kept next to the builder so the
// route and the URL handed to clients can't drift apart.
const WEBHOOK_PATH = '/api/v1/webhooks/leads';

// Where this API is reachable from the public internet. The browser can't work
// this out on its own — in dev it talks to Vite on :5173, which proxies to the
// API, and in production the panel and the API may sit on different hosts. So
// the URL is always built here, from config when it's set and otherwise from
// the request itself (correct behind one proxy hop, which app.js trusts).
function publicApiOrigin(req) {
  const configured = process.env.PUBLIC_API_URL;
  if (configured) {
    return configured.replace(/\/+$/, '');
  }
  return `${req.protocol}://${req.get('host')}`;
}

// The key rides in the query string because most Contact Form 7 connectors
// offer a URL field and nothing else. Anything that can set headers should use
// the bare API key with X-API-Key instead — that keeps it out of access logs.
function buildWebhookUrl(req, apiKey) {
  return `${publicApiOrigin(req)}${WEBHOOK_PATH}?apiKey=${encodeURIComponent(apiKey)}`;
}

module.exports = { buildWebhookUrl, WEBHOOK_PATH };
