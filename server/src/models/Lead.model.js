const { Schema, model } = require('mongoose');

// 'Pending' is where every lead starts and means nobody has worked it yet —
// which is what makes the >24h staleness highlight meaningful. It is deliberately
// not in SETTABLE_STATUSES: if a lead could be moved back to Pending, "untouched
// for 24 hours" would stop being true and the warning would be gameable.
const LEAD_STATUSES = ['Pending', 'In Process', 'Closed', 'Junk'];
const SETTABLE_STATUSES = LEAD_STATUSES.filter((s) => s !== 'Pending');

// How long a lead may sit unworked before the list calls it out.
const STALE_AFTER_MS = 24 * 60 * 60 * 1000;

const leadSchema = new Schema(
  {
    clientId: { type: Schema.Types.ObjectId, ref: 'Client', required: true, index: true },
    formName: { type: String, trim: true },
    fullName: { type: String, trim: true },
    email: { type: String, trim: true, lowercase: true },

    // Normalized to E.164 when the number parses, so duplicate matching and
    // tel:/WhatsApp links work off one canonical form. An invalid number is kept
    // verbatim here instead — a typo'd number is still worth showing an agent.
    phone: { type: String, trim: true, index: true },
    phoneE164: { type: String, default: null, index: true },
    phoneDisplay: { type: String, default: '' },
    phoneCountry: { type: String, default: null },
    // MOBILE / FIXED_LINE / … — decides whether a WhatsApp link is offered.
    phoneType: { type: String, default: null },
    phoneValid: { type: Boolean, default: false },
    // What actually arrived, kept only when normalization changed it.
    phoneRaw: { type: String, default: null },

    status: {
      type: String,
      enum: LEAD_STATUSES,
      default: 'Pending',
      index: true,
    },
    sourceUrl: { type: String, trim: true },
    customFields: { type: Map, of: Schema.Types.Mixed, default: {} },
    followUpDate: { type: Date, default: null, index: true },
  },
  { timestamps: { createdAt: 'createdAt', updatedAt: false } }
);

leadSchema.index({ clientId: 1, status: 1, createdAt: -1 });
leadSchema.index({ clientId: 1, followUpDate: 1 });
// Duplicate detection matches on either channel within one tenant.
leadSchema.index({ clientId: 1, email: 1 });
leadSchema.index({ clientId: 1, phoneE164: 1 });

const Lead = model('Lead', leadSchema);

module.exports = Lead;
module.exports.LEAD_STATUSES = LEAD_STATUSES;
module.exports.SETTABLE_STATUSES = SETTABLE_STATUSES;
module.exports.STALE_AFTER_MS = STALE_AFTER_MS;
