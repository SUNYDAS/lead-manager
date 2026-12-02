const { Types } = require('mongoose');
const Lead = require('../models/Lead.model');

// Two submissions from the same person are the common case, not the exception:
// someone fills a form twice, or fills one form on two different pages.
//
// Matching is on email or phone within a single tenant — never across tenants,
// where the same person legitimately is two separate leads belonging to two
// different businesses. Phone matching uses phoneE164 so "+91 90000 12345" and
// "9000012345" collide the way they should; raw-string matching would miss it.
async function annotateDuplicates(leads) {
  if (!leads || leads.length === 0) return leads;

  const emails = [...new Set(leads.map((l) => l.email).filter(Boolean))];
  const phones = [...new Set(leads.map((l) => l.phoneE164).filter(Boolean))];
  if (emails.length === 0 && phones.length === 0) {
    return leads.map((l) => ({ ...l, duplicateCount: 0, isRepeat: false }));
  }

  const tenantOf = (lead) => String(lead.clientId?._id ?? lead.clientId);
  const clientIds = [...new Set(leads.map(tenantOf))].map((id) => new Types.ObjectId(id));

  const or = [];
  if (emails.length) or.push({ email: { $in: emails } });
  if (phones.length) or.push({ phoneE164: { $in: phones } });

  const related = await Lead.find({ clientId: { $in: clientIds }, $or: or })
    .select('clientId email phoneE164 createdAt')
    .lean();

  // Buckets are keyed per tenant, so one client's leads can never be called
  // duplicates of another's.
  const byEmail = new Map();
  const byPhone = new Map();
  for (const row of related) {
    const tenant = String(row.clientId);
    if (row.email) {
      const key = `${tenant}|${row.email}`;
      byEmail.set(key, [...(byEmail.get(key) || []), row]);
    }
    if (row.phoneE164) {
      const key = `${tenant}|${row.phoneE164}`;
      byPhone.set(key, [...(byPhone.get(key) || []), row]);
    }
  }

  return leads.map((lead) => {
    const tenant = tenantOf(lead);
    const matches = new Map();

    if (lead.email) {
      for (const row of byEmail.get(`${tenant}|${lead.email}`) || []) {
        if (String(row._id) !== String(lead._id)) matches.set(String(row._id), row);
      }
    }
    if (lead.phoneE164) {
      for (const row of byPhone.get(`${tenant}|${lead.phoneE164}`) || []) {
        if (String(row._id) !== String(lead._id)) matches.set(String(row._id), row);
      }
    }

    const duplicates = [...matches.values()];

    return {
      ...lead,
      duplicateCount: duplicates.length,
      // The earliest submission is the original; anything after it is the
      // repeat, and that is the one an agent can usually skip.
      isRepeat: duplicates.some((d) => new Date(d.createdAt) < new Date(lead.createdAt)),
    };
  });
}

module.exports = { annotateDuplicates };
