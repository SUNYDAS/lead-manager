const AuditLog = require('../models/AuditLog.model');

// Auditing must never be the reason a request fails: a write that succeeded but
// whose log entry didn't is bad, but failing the request after the fact is
// worse. Failures are logged to the console instead of thrown.
async function recordAudit(req, { action, clientId, targetUserId = null, metadata = {} }) {
  try {
    return await AuditLog.create({
      actorUserId: req.user.impersonatorId || req.user.userId,
      action,
      clientId,
      targetUserId,
      metadata,
      ip: req.ip,
    });
  } catch (err) {
    console.error(`[audit] failed to record ${action}`, err.message);
    return null;
  }
}

module.exports = { recordAudit };
