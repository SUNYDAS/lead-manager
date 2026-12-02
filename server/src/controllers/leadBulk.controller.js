const { Types } = require('mongoose');
const Lead = require('../models/Lead.model');
const Activity = require('../models/Activity.model');
const { SETTABLE_STATUSES } = require('../models/Lead.model');

// The full matching set for one lead, for comparing repeats side by side.
async function getLeadDuplicates(req, res) {
  const lead = Types.ObjectId.isValid(req.params.id)
    ? await Lead.findOne({ _id: req.params.id, ...req.tenantFilter })
    : null;
  if (!lead) {
    return res.status(404).json({ error: 'Not Found' });
  }

  const or = [];
  if (lead.email) or.push({ email: lead.email });
  if (lead.phoneE164) or.push({ phoneE164: lead.phoneE164 });
  if (or.length === 0) return res.json([]);

  const duplicates = await Lead.find({
    _id: { $ne: lead._id },
    clientId: lead.clientId,
    $or: or,
  }).sort({ createdAt: 1 });

  res.json(duplicates);
}

// Every bulk route re-scopes by tenantFilter rather than trusting the id list:
// a client user posting another tenant's ids simply matches nothing.
function parseIds(req, res) {
  const ids = req.body?.ids;
  if (!Array.isArray(ids) || ids.length === 0) {
    res.status(400).json({ error: 'ids must be a non-empty array' });
    return null;
  }
  if (ids.length > 500) {
    res.status(400).json({ error: 'ids must contain at most 500 leads' });
    return null;
  }

  const valid = ids.filter((id) => Types.ObjectId.isValid(id)).map((id) => new Types.ObjectId(id));
  if (valid.length === 0) {
    res.status(400).json({ error: 'ids contained no valid lead ids' });
    return null;
  }
  return valid;
}

async function bulkUpdateStatus(req, res) {
  const { status } = req.body;
  if (!SETTABLE_STATUSES.includes(status)) {
    return res.status(400).json({ error: `status must be one of ${SETTABLE_STATUSES.join(', ')}` });
  }

  const ids = parseIds(req, res);
  if (!ids) return;

  const scoped = { _id: { $in: ids }, ...req.tenantFilter };
  const affected = await Lead.find(scoped).select('_id status');

  await Lead.updateMany(scoped, { status });

  // One activity per lead that actually moved, matching what a single status
  // change writes — a bulk edit shouldn't be invisible on a lead's timeline.
  const changed = affected.filter((l) => l.status !== status);
  if (changed.length > 0) {
    await Activity.insertMany(
      changed.map((l) => ({
        leadId: l._id,
        userId: req.user.userId,
        type: 'status_change',
        body: `${l.status} → ${status}`,
      }))
    );
  }

  res.json({ matched: affected.length, changed: changed.length, status });
}

async function bulkDeleteLeads(req, res) {
  const ids = parseIds(req, res);
  if (!ids) return;

  const leadIds = await Lead.find({ _id: { $in: ids }, ...req.tenantFilter }).distinct('_id');

  // Activities hang off the lead and carry no tenant of their own, so they go
  // with it — otherwise they linger unreachable.
  await Activity.deleteMany({ leadId: { $in: leadIds } });
  const result = await Lead.deleteMany({ _id: { $in: leadIds } });

  res.json({ deleted: result.deletedCount });
}

module.exports = { getLeadDuplicates, bulkUpdateStatus, bulkDeleteLeads };
