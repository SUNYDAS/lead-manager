const { Types } = require('mongoose');
const User = require('../models/User.model');
const AuditLog = require('../models/AuditLog.model');
const { loadClientWithAccessKey } = require('../utils/clientAccess.util');
const { signViewAsToken, verifyAccessToken } = require('../utils/jwt.util');
const { recordAudit } = require('../utils/audit.util');
const { buildUserProfile } = require('../utils/userProfile.util');

// Starts an impersonated session. The admin's own refresh cookie is left
// untouched, so exiting is just a refresh back to their real token — there is
// no second login and no way to strand them in the client's portal.
async function startViewAs(req, res) {
  const client = await loadClientWithAccessKey(req, res);
  if (!client) return;

  // Impersonation targets a real login, not the tenant in the abstract: the
  // portal is shaped by which user is looking at it, so there has to be one.
  const requestedId = req.body?.userId;
  const target = requestedId
    ? Types.ObjectId.isValid(requestedId) &&
      (await User.findOne({ _id: requestedId, clientId: client._id, role: 'CLIENT_USER' }))
    : await User.findOne({ clientId: client._id, role: 'CLIENT_USER' }).sort({ createdAt: 1 });

  if (!target) {
    return res.status(409).json({
      error: requestedId
        ? 'That user does not belong to this client'
        : 'This client has no login yet — create one before viewing as the client',
    });
  }

  const entry = await recordAudit(req, {
    action: 'client.view_as.start',
    clientId: client._id,
    targetUserId: target._id,
    metadata: { clientName: client.name, targetEmail: target.email },
  });

  const accessToken = signViewAsToken(target, {
    impersonatorId: req.user.userId,
    auditId: entry?._id,
  });

  res.json({
    accessToken,
    user: await buildUserProfile(target),
    clientName: client.name,
    auditId: entry?._id ?? null,
  });
}

// Deliberately outside requireAuth: that middleware rejects every non-GET from
// an impersonated session, and this is the one POST such a session must be able
// to make. It verifies the token itself and accepts nothing else.
async function endViewAs(req, res) {
  const [scheme, token] = (req.headers.authorization || '').split(' ');
  if (scheme !== 'Bearer' || !token) {
    return res.status(401).json({ error: 'Missing or malformed Authorization header' });
  }

  let payload;
  try {
    payload = verifyAccessToken(token);
  } catch (err) {
    // An expired impersonation token still ends a session — the admin is going
    // back to their own identity either way, so say so rather than 401.
    return res.json({ ok: true, expired: true });
  }

  if (!payload.viewAs) {
    return res.status(400).json({ error: 'Not an impersonated session' });
  }

  if (payload.auditId && Types.ObjectId.isValid(payload.auditId)) {
    await AuditLog.findByIdAndUpdate(payload.auditId, { endedAt: new Date() });
    await AuditLog.create({
      actorUserId: payload.impersonatorId,
      action: 'client.view_as.end',
      clientId: payload.clientId,
      targetUserId: payload.userId,
      metadata: { startedEntry: payload.auditId },
      ip: req.ip,
    });
  }

  res.json({ ok: true });
}

module.exports = { startViewAs, endViewAs };
