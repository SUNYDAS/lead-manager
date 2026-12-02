const { Types } = require('mongoose');
const Lead = require('../models/Lead.model');
const { annotateDuplicates } = require('../utils/duplicates.util');
const { recordAudit } = require('../utils/audit.util');
const Activity = require('../models/Activity.model');

const { LEAD_STATUSES: STATUSES, SETTABLE_STATUSES, STALE_AFTER_MS } = require('./../models/Lead.model');
const SORTABLE_FIELDS = { createdAt: 'createdAt', fullName: 'fullName', status: 'status' };

function buildLeadFilter(req) {
  const { status, dateFrom, dateTo, search } = req.query;
  const filter = { ...req.tenantFilter };

  if (status) {
    if (!STATUSES.includes(status)) {
      const err = new Error(`status must be one of ${STATUSES.join(', ')}`);
      err.status = 400;
      throw err;
    }
    filter.status = status;
  }

  if (dateFrom || dateTo) {
    filter.createdAt = {};
    if (dateFrom) filter.createdAt.$gte = new Date(dateFrom);
    // A bare "2026-09-26" parses as midnight, so an inclusive-looking "to this
    // date" would silently drop everything that arrived during that day. A
    // date-only bound is stretched to the end of it; a full timestamp is
    // already explicit and is left alone.
    if (dateTo) {
      filter.createdAt.$lte = /^\d{4}-\d{2}-\d{2}$/.test(dateTo)
        ? new Date(`${dateTo}T23:59:59.999`)
        : new Date(dateTo);
    }
  }

  if (search) {
    const term = search.trim();
    if (term) {
      const regex = new RegExp(term.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
      filter.$or = [{ fullName: regex }, { email: regex }, { phone: regex }];
    }
  }

  return filter;
}

async function listLeads(req, res) {
  let filter;
  try {
    filter = buildLeadFilter(req);
  } catch (err) {
    return res.status(err.status || 400).json({ error: err.message });
  }

  const sortField = SORTABLE_FIELDS[req.query.sortBy] || 'createdAt';
  const sortDir = req.query.sortDir === 'asc' ? 1 : -1;

  const page = Math.max(1, parseInt(req.query.page, 10) || 1);
  const limit = Math.min(100, Math.max(1, parseInt(req.query.limit, 10) || 25));

  // Unworked leads always float to the top of the table, ahead of whatever
  // secondary sort is applied — that requires a computed sort key, so this
  // can't be a plain .find().sort() and needs an aggregation pipeline instead.
  const [result] = await Lead.aggregate([
    { $match: filter },
    { $addFields: { _newFirst: { $cond: [{ $eq: ['$status', 'Pending'] }, 0, 1] } } },
    { $sort: { _newFirst: 1, [sortField]: sortDir } },
    {
      $facet: {
        data: [
          { $skip: (page - 1) * limit },
          { $limit: limit },
          {
            $lookup: {
              from: 'clients',
              let: { cid: '$clientId' },
              pipeline: [{ $match: { $expr: { $eq: ['$_id', '$$cid'] } } }, { $project: { name: 1 } }],
              as: 'clientId',
            },
          },
          { $unwind: { path: '$clientId', preserveNullAndEmptyArrays: true } },
          { $project: { _newFirst: 0 } },
        ],
        totalCount: [{ $count: 'count' }],
      },
    },
  ]);

  const leads = await annotateDuplicates(result.data);
  const total = result.totalCount[0]?.count ?? 0;

  res.json({ leads, total, page, limit, pages: Math.max(1, Math.ceil(total / limit)) });
}

async function getLeadStats(req, res) {
  const filter = { ...req.tenantFilter };
  const startOfWeek = new Date();
  startOfWeek.setDate(startOfWeek.getDate() - 7);
  const staleBefore = new Date(Date.now() - STALE_AFTER_MS);

  const [total, pending, inProcess, stale, thisWeek] = await Promise.all([
    Lead.countDocuments(filter),
    Lead.countDocuments({ ...filter, status: 'Pending' }),
    Lead.countDocuments({ ...filter, status: 'In Process' }),
    // The number worth acting on first: untouched, and past the 24h mark.
    Lead.countDocuments({ ...filter, status: 'Pending', createdAt: { $lt: staleBefore } }),
    Lead.countDocuments({ ...filter, createdAt: { $gte: startOfWeek } }),
  ]);

  res.json({ total, pending, inProcess, stale, thisWeek });
}

async function exportLeadsCsv(req, res) {
  let filter;
  try {
    filter = buildLeadFilter(req);
  } catch (err) {
    return res.status(err.status || 400).json({ error: err.message });
  }

  const selected = Array.isArray(req.query.ids)
    ? req.query.ids
    : typeof req.query.ids === 'string' && req.query.ids
      ? req.query.ids.split(',')
      : null;

  if (selected) {
    const valid = selected.filter((id) => Types.ObjectId.isValid(id)).map((id) => new Types.ObjectId(id));
    // Still scoped to the tenant: a posted id list is never trusted on its own.
    filter = { _id: { $in: valid }, ...req.tenantFilter };
  }

  const leads = await Lead.find(filter).sort({ createdAt: -1 }).populate('clientId', 'name');

  const header = ['Name', 'Email', 'Phone', 'Status', 'Source', 'Client', 'Follow-up Date', 'Received'];
  const csvEscape = (value) => {
    const str = value === null || value === undefined ? '' : String(value);
    return /[",\n]/.test(str) ? `"${str.replace(/"/g, '""')}"` : str;
  };

  const rows = leads.map((lead) =>
    [
      lead.fullName,
      lead.email,
      lead.phoneE164 || lead.phone,
      lead.status,
      lead.formName,
      lead.clientId?.name,
      lead.followUpDate ? lead.followUpDate.toISOString() : '',
      lead.createdAt.toISOString(),
    ]
      .map(csvEscape)
      .join(',')
  );

  const csv = [header.join(','), ...rows].join('\n');

  // Role scoping is already handled by tenantScope: a CLIENT_USER can only
  // ever reach their own tenant's rows. What was missing was a record that the
  // download happened at all, since a CSV of leads is personal data leaving the
  // system. An admin export spanning every client has no single clientId.
  await recordAudit(req, {
    action: 'lead.export',
    clientId: req.tenantFilter?.clientId ?? null,
    metadata: {
      rows: leads.length,
      handPicked: Boolean(selected),
      filters: {
        status: req.query.status || null,
        search: req.query.search || null,
        dateFrom: req.query.dateFrom || null,
        dateTo: req.query.dateTo || null,
        clientId: req.query.clientId || null,
      },
    },
  });

  res.setHeader('Content-Type', 'text/csv');
  res.setHeader('Content-Disposition', `attachment; filename="leads-${Date.now()}.csv"`);
  res.send(csv);
}

async function getLead(req, res) {
  const lead = await Lead.findOne({ _id: req.params.id, ...req.tenantFilter }).populate('clientId', 'name');
  if (!lead) {
    return res.status(404).json({ error: 'Not Found' });
  }
  res.json(lead);
}

async function updateLeadStatus(req, res) {
  const { status } = req.body;
  if (!SETTABLE_STATUSES.includes(status)) {
    return res.status(400).json({ error: `status must be one of ${SETTABLE_STATUSES.join(', ')}` });
  }

  const previous = await Lead.findOne({ _id: req.params.id, ...req.tenantFilter });
  if (!previous) {
    return res.status(404).json({ error: 'Not Found' });
  }

  const lead = await Lead.findByIdAndUpdate(previous._id, { status }, { new: true });

  if (previous.status !== status) {
    await Activity.create({
      leadId: lead._id,
      userId: req.user.userId,
      type: 'status_change',
      body: `${previous.status} → ${status}`,
    });
  }

  res.json(lead);
}

async function updateFollowUp(req, res) {
  const { followUpDate } = req.body;
  const next = followUpDate ? new Date(followUpDate) : null;

  if (next && Number.isNaN(next.getTime())) {
    return res.status(400).json({ error: 'followUpDate must be a valid date' });
  }

  const previous = await Lead.findOne({ _id: req.params.id, ...req.tenantFilter });
  if (!previous) {
    return res.status(404).json({ error: 'Not Found' });
  }

  const lead = await Lead.findByIdAndUpdate(previous._id, { followUpDate: next }, { new: true });

  // Same dedupe rule as status changes: only record an activity when the
  // value actually moved, so re-saving an unchanged date doesn't spam the log.
  const previousTime = previous.followUpDate ? previous.followUpDate.getTime() : null;
  const nextTime = next ? next.getTime() : null;

  if (previousTime !== nextTime) {
    // The body holds a raw ISO timestamp (or '' when cleared) rather than a
    // preformatted string — the client renders it in the reader's own
    // timezone, which the server has no way to know.
    await Activity.create({
      leadId: lead._id,
      userId: req.user.userId,
      type: 'follow_up',
      body: next ? next.toISOString() : '',
    });
  }

  res.json(lead);
}

module.exports = {
  listLeads,
  getLead,
  getLeadStats,
  exportLeadsCsv,
  updateLeadStatus,
  updateFollowUp,
};
