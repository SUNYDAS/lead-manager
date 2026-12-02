const Lead = require('../models/Lead.model');
const Activity = require('../models/Activity.model');

// Always re-verify the parent lead is in-tenant before touching activities —
// an activity has no clientId of its own, so it inherits its tenant from the lead.
async function assertLeadInTenant(req) {
  return Lead.findOne({ _id: req.params.id, ...req.tenantFilter });
}

async function listActivities(req, res) {
  const lead = await assertLeadInTenant(req);
  if (!lead) {
    return res.status(404).json({ error: 'Not Found' });
  }

  const activities = await Activity.find({ leadId: lead._id })
    .sort({ createdAt: -1 })
    .populate('userId', 'fullName email');

  res.json(activities);
}

async function createNote(req, res) {
  const { body } = req.body;
  if (!body || !body.trim()) {
    return res.status(400).json({ error: 'body is required' });
  }

  const lead = await assertLeadInTenant(req);
  if (!lead) {
    return res.status(404).json({ error: 'Not Found' });
  }

  const activity = await Activity.create({
    leadId: lead._id,
    userId: req.user.userId,
    type: 'note',
    body: body.trim(),
  });

  res.status(201).json(activity);
}

module.exports = { listActivities, createNote };
