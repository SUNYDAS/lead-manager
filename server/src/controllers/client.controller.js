const crypto = require('crypto');
const { Types } = require('mongoose');
const bcrypt = require('bcryptjs');
const Client = require('../models/Client.model');
const { CLIENT_STATUSES } = require('../models/Client.model');
const User = require('../models/User.model');
const Lead = require('../models/Lead.model');
const Activity = require('../models/Activity.model');
const WebhookEvent = require('../models/WebhookEvent.model');
const { buildWebhookUrl } = require('../utils/webhookUrl.util');
const { loadClientWithAccessKey } = require('../utils/clientAccess.util');
const { recordAudit } = require('../utils/audit.util');

const SALT_ROUNDS = Number(process.env.BCRYPT_SALT_ROUNDS) || 12;

function generateApiKey() {
  return crypto.randomBytes(32).toString('hex');
}

async function createClient(req, res) {
  const { name, accessKey } = req.body;
  if (!name) {
    return res.status(400).json({ error: 'name is required' });
  }
  if (!accessKey || typeof accessKey !== 'string' || accessKey.length < 6) {
    return res.status(400).json({ error: 'accessKey is required and must be at least 6 characters' });
  }

  const client = await Client.create({
    name,
    apiKey: generateApiKey(),
    accessKeyHash: await bcrypt.hash(accessKey, SALT_ROUNDS),
  });
  res.status(201).json(client);
}

async function listClients(req, res) {
  const clients = await Client.find({}).sort({ createdAt: -1 });
  res.json(clients);
}

async function getClient(req, res) {
  const client = Types.ObjectId.isValid(req.params.id) ? await Client.findById(req.params.id) : null;
  if (!client) {
    return res.status(404).json({ error: 'Not Found' });
  }
  res.json(client);
}

// Standalone check, for actions the UI gates but that don't post to a client
// endpoint of their own (opening a tenant's leads, adding a user).
async function verifyAccessKey(req, res) {
  const client = await loadClientWithAccessKey(req, res);
  if (!client) return;
  res.json({ ok: true });
}

// One-time bootstrap for clients that predate access keys. Never overwrites an
// existing key — rotating one is a different, deliberate operation.
async function setAccessKey(req, res) {
  const client = Types.ObjectId.isValid(req.params.id) ? await Client.findById(req.params.id) : null;
  if (!client) {
    return res.status(404).json({ error: 'Not Found' });
  }
  if (client.accessKeyHash) {
    return res.status(409).json({ error: 'This client already has an access key' });
  }

  const { accessKey } = req.body;
  if (!accessKey || typeof accessKey !== 'string' || accessKey.length < 6) {
    return res.status(400).json({ error: 'accessKey is required and must be at least 6 characters' });
  }

  client.accessKeyHash = await bcrypt.hash(accessKey, SALT_ROUNDS);
  await client.save();
  res.json(client);
}

// The only route that ever returns an API key. The list and detail responses
// strip it, so copying one always costs an access key. Returns the ready-made
// webhook URL alongside it — that is what actually gets pasted into a form
// plugin, and the admin panel has no way to build it itself.
async function revealApiKey(req, res) {
  const client = await loadClientWithAccessKey(req, res);
  if (!client) return;

  // First unlock is the moment the key is actually handed over, which is what
  // the onboarding checklist means by "issued".
  if (!client.apiKeyIssuedAt) {
    client.apiKeyIssuedAt = new Date();
    await client.save();
  }

  await recordAudit(req, { action: 'client.api_key.reveal', clientId: client._id });

  res.json({ apiKey: client.apiKey, webhookUrl: buildWebhookUrl(req, client.apiKey) });
}

async function regenerateApiKey(req, res) {
  const client = await loadClientWithAccessKey(req, res);
  if (!client) return;

  client.apiKey = generateApiKey();
  await client.save();

  await recordAudit(req, { action: 'client.api_key.regenerate', clientId: client._id });

  res.json(client);
}

async function setClientStatus(req, res) {
  const { status } = req.body;
  if (!CLIENT_STATUSES.includes(status)) {
    return res.status(400).json({ error: `status must be one of: ${CLIENT_STATUSES.join(', ')}` });
  }

  const client = await loadClientWithAccessKey(req, res);
  if (!client) return;

  const previous = client.status;
  client.status = status;
  await client.save();

  await recordAudit(req, {
    action: 'client.status.change',
    clientId: client._id,
    metadata: { from: previous, to: status },
  });

  res.json(client);
}

// Second confirmation step lives server-side too: the caller must echo the
// client's exact name back, so a stray/automated DELETE can't wipe a tenant.
async function deleteClient(req, res) {
  const client = await loadClientWithAccessKey(req, res);
  if (!client) return;

  if (req.body?.confirmName !== client.name) {
    return res.status(400).json({ error: 'confirmName must match the client name exactly' });
  }

  await recordAudit(req, {
    action: 'client.delete',
    clientId: client._id,
    metadata: { clientName: client.name },
  });

  const leadIds = await Lead.find({ clientId: client._id }).distinct('_id');

  await Activity.deleteMany({ leadId: { $in: leadIds } });
  await Lead.deleteMany({ clientId: client._id });
  await WebhookEvent.deleteMany({ clientId: client._id });
  await User.deleteMany({ clientId: client._id });
  await client.deleteOne();

  res.status(204).send();
}

module.exports = {
  createClient,
  listClients,
  getClient,
  verifyAccessKey,
  setAccessKey,
  revealApiKey,
  regenerateApiKey,
  setClientStatus,
  deleteClient,
};
