const { Types } = require('mongoose');
const Client = require('../models/Client.model');
const User = require('../models/User.model');
const Lead = require('../models/Lead.model');
const WebhookEvent = require('../models/WebhookEvent.model');

// Every step but one is derived from data that already exists, rather than
// being a checkbox someone remembers to tick. Derived state can't drift: if a
// client's leads are deleted the checklist honestly regresses, and nobody can
// mark a client "connected" that never sent us anything.
async function getClientOnboarding(req, res) {
  const client = Types.ObjectId.isValid(req.params.id) ? await Client.findById(req.params.id) : null;
  if (!client) {
    return res.status(404).json({ error: 'Not Found' });
  }

  const clientId = client._id;

  const [firstEvent, firstLead, firstUser] = await Promise.all([
    WebhookEvent.findOne({ clientId }).sort({ receivedAt: 1 }).select('receivedAt status'),
    Lead.findOne({ clientId }).sort({ createdAt: 1 }).select('createdAt fullName email'),
    User.findOne({ clientId, role: 'CLIENT_USER' }).sort({ createdAt: 1 }).select('createdAt email'),
  ]);

  const steps = [
    {
      key: 'account_created',
      label: 'Account created',
      description: 'The client exists and has an access key.',
      done: true,
      at: client.createdAt,
    },
    {
      key: 'api_key_issued',
      label: 'API key issued',
      description: 'The integration key has been unlocked and handed over.',
      done: Boolean(client.apiKeyIssuedAt),
      at: client.apiKeyIssuedAt,
      hint: 'Copy the webhook URL or API key from this client to mark this done.',
    },
    {
      key: 'source_connected',
      label: 'First source connected',
      description: 'Their form reached the webhook with a valid key.',
      done: Boolean(firstEvent),
      at: firstEvent?.receivedAt ?? null,
      hint: 'Nothing has posted to the webhook URL yet.',
    },
    {
      key: 'first_lead',
      label: 'First lead received',
      description: 'A submission was mapped into a lead successfully.',
      done: Boolean(firstLead),
      at: firstLead?.createdAt ?? null,
      // A connected source with no lead means submissions are arriving but
      // failing to map — the distinction between these two steps is the point.
      hint: firstEvent
        ? 'Submissions are arriving but none produced a lead — check Integrations for the failures.'
        : 'Waiting on the first submission.',
    },
    {
      key: 'user_invited',
      label: 'Client user invited',
      description: 'Someone at the client can log in and see their leads.',
      done: Boolean(firstUser),
      at: firstUser?.createdAt ?? null,
      hint: 'Add a login from the Users tab.',
    },
  ];

  const completed = steps.filter((s) => s.done).length;

  res.json({
    steps,
    completed,
    total: steps.length,
    complete: completed === steps.length,
  });
}

module.exports = { getClientOnboarding };
