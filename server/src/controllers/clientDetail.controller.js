const crypto = require('crypto');
const { Types } = require('mongoose');
const bcrypt = require('bcryptjs');
const Client = require('../models/Client.model');
const User = require('../models/User.model');
const Lead = require('../models/Lead.model');
const Activity = require('../models/Activity.model');
const WebhookEvent = require('../models/WebhookEvent.model');
const { loadClientWithAccessKey } = require('../utils/clientAccess.util');
const { recordAudit } = require('../utils/audit.util');
const AuditLog = require('../models/AuditLog.model');

const SALT_ROUNDS = Number(process.env.BCRYPT_SALT_ROUNDS) || 12;

async function findClientOr404(req, res) {
  // Same guard as clientAccess.util: a malformed id is a 404, not a CastError.
  const client = Types.ObjectId.isValid(req.params.id) ? await Client.findById(req.params.id) : null;
  if (!client) {
    res.status(404).json({ error: 'Not Found' });
    return null;
  }
  return client;
}

// Everything the Overview tab needs in one round trip — the tab is the first
// thing rendered, so it shouldn't fan out into six separate requests.
async function getClientOverview(req, res) {
  const client = await findClientOr404(req, res);
  if (!client) return;

  const clientId = client._id;

  const [byStatus, totalLeads, latestLead, userCount, eventCounts, latestEvent] = await Promise.all([
    Lead.aggregate([{ $match: { clientId } }, { $group: { _id: '$status', count: { $sum: 1 } } }]),
    Lead.countDocuments({ clientId }),
    Lead.findOne({ clientId }).sort({ createdAt: -1 }).select('createdAt fullName email'),
    User.countDocuments({ clientId }),
    WebhookEvent.aggregate([{ $match: { clientId } }, { $group: { _id: '$status', count: { $sum: 1 } } }]),
    WebhookEvent.findOne({ clientId }).sort({ receivedAt: -1 }).select('receivedAt status errorMessage'),
  ]);

  const tally = (rows) => rows.reduce((acc, r) => ({ ...acc, [r._id]: r.count }), {});

  res.json({
    client,
    leads: { total: totalLeads, byStatus: tally(byStatus), latest: latestLead },
    users: { total: userCount },
    webhook: { byStatus: tally(eventCounts), latest: latestEvent },
  });
}

async function listClientUsers(req, res) {
  const client = await findClientOr404(req, res);
  if (!client) return;

  // passwordHash is never selected — it can't be turned back into a password,
  // so there is nothing to show and no reason to move it across the wire.
  const users = await User.find({ clientId: client._id })
    .select('email fullName role createdAt')
    .sort({ createdAt: 1 });

  res.json(users);
}

// A bcrypt hash is one-way, so an admin can never be shown an existing
// password. Setting a new one and returning it exactly once is the closest
// equivalent: the admin hands it over, and it is a hash again from here.
async function resetUserPassword(req, res) {
  const client = await loadClientWithAccessKey(req, res);
  if (!client) return;

  const user = Types.ObjectId.isValid(req.params.userId)
    ? await User.findOne({ _id: req.params.userId, clientId: client._id })
    : null;
  if (!user) {
    return res.status(404).json({ error: 'Not Found' });
  }

  const supplied = req.body?.newPassword;
  if (supplied && (typeof supplied !== 'string' || supplied.length < 8)) {
    return res.status(400).json({ error: 'newPassword must be at least 8 characters' });
  }

  // base64url keeps it copy-pasteable — no characters that break on selection.
  const password = supplied || crypto.randomBytes(12).toString('base64url');

  user.passwordHash = await bcrypt.hash(password, SALT_ROUNDS);
  await user.save();

  await recordAudit(req, {
    action: 'client.user.password_reset',
    clientId: client._id,
    targetUserId: user._id,
    metadata: { email: user.email, generated: !supplied },
  });

  res.json({ email: user.email, password });
}

// The Integrations tab: what the client's forms have actually been sending,
// including the failures, which is where broken field mappings show up.
async function listClientWebhookEvents(req, res) {
  const client = await findClientOr404(req, res);
  if (!client) return;

  const limit = Math.min(100, Math.max(1, parseInt(req.query.limit, 10) || 25));
  const filter = { clientId: client._id };
  if (['pending', 'processed', 'failed'].includes(req.query.status)) {
    filter.status = req.query.status;
  }

  const events = await WebhookEvent.find(filter).sort({ receivedAt: -1 }).limit(limit);
  res.json(events);
}

// Activity has no clientId of its own — it hangs off a lead — so the client's
// leads are resolved first and the activity is matched against those.
async function listClientActivity(req, res) {
  const client = await findClientOr404(req, res);
  if (!client) return;

  const limit = Math.min(100, Math.max(1, parseInt(req.query.limit, 10) || 50));

  const leadIds = await Lead.find({ clientId: client._id }).distinct('_id');
  const activities = await Activity.find({ leadId: { $in: leadIds } })
    .sort({ createdAt: -1 })
    .limit(limit)
    .populate('userId', 'fullName email')
    .populate('leadId', 'fullName email');

  res.json(activities);
}

// The admin-side counterpart to the lead activity feed: who did what to this
// client, including who looked at their portal and for how long.
async function listClientAudit(req, res) {
  const client = await findClientOr404(req, res);
  if (!client) return;

  const limit = Math.min(100, Math.max(1, parseInt(req.query.limit, 10) || 50));
  const entries = await AuditLog.find({ clientId: client._id })
    .sort({ createdAt: -1 })
    .limit(limit)
    .populate('actorUserId', 'fullName email')
    .populate('targetUserId', 'fullName email');

  res.json(entries);
}

module.exports = {
  getClientOverview,
  listClientUsers,
  resetUserPassword,
  listClientWebhookEvents,
  listClientActivity,
  listClientAudit,
};
