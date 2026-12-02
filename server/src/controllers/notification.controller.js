const Lead = require('../models/Lead.model');

// Notifications aren't a stored collection — they're derived live from any
// lead in-tenant with a followUpDate that's overdue or coming up within 24h.
async function listNotifications(req, res) {
  const filter = { ...req.tenantFilter };
  const horizon = new Date(Date.now() + 24 * 60 * 60 * 1000);

  const leads = await Lead.find({ ...filter, followUpDate: { $ne: null, $lte: horizon } })
    .sort({ followUpDate: 1 })
    .populate('clientId', 'name');

  const now = new Date();
  const notifications = leads.map((lead) => ({
    leadId: lead._id,
    fullName: lead.fullName,
    clientName: lead.clientId?.name ?? null,
    followUpDate: lead.followUpDate,
    overdue: lead.followUpDate < now,
  }));

  res.json({ notifications, count: notifications.length });
}

module.exports = { listNotifications };
