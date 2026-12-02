const { Schema, model } = require('mongoose');

// Sensitive things an agency admin can do to a client. Impersonation is the
// reason this exists, but the same trail covers the other actions an admin has
// to present an access key for — a log with one action type in it is not a log.
const AUDIT_ACTIONS = [
  'client.view_as.start',
  'client.view_as.end',
  'client.api_key.reveal',
  'client.api_key.regenerate',
  'client.status.change',
  'client.user.password_reset',
  'client.delete',
  // A CSV of leads is a file of personal data leaving the system.
  'lead.export',
];

const auditLogSchema = new Schema({
  actorUserId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  action: { type: String, enum: AUDIT_ACTIONS, required: true },
  clientId: { type: Schema.Types.ObjectId, ref: 'Client', index: true },
  // Who was impersonated, or whose password was reset.
  targetUserId: { type: Schema.Types.ObjectId, ref: 'User', default: null },
  // Whatever makes the entry readable later: the status that was set, the
  // client's name at the time so a deleted tenant still has a legible trail.
  metadata: { type: Object, default: {} },
  ip: { type: String },
  createdAt: { type: Date, default: Date.now, index: true },
  // Only for view_as sessions, stamped when the admin exits. Null means the
  // session was never closed cleanly — a tab was shut, or the token expired.
  endedAt: { type: Date, default: null },
});

auditLogSchema.index({ clientId: 1, createdAt: -1 });

const AuditLog = model('AuditLog', auditLogSchema);

module.exports = AuditLog;
module.exports.AUDIT_ACTIONS = AUDIT_ACTIONS;
