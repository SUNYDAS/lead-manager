const { Types } = require('mongoose');

// Must run after requireAuth. Pins every downstream query to the caller's
// own clientId for CLIENT_USER, and rejects any attempt to smuggle a
// different clientId in via body/query instead of trusting the client.
function tenantScope(req, res, next) {
  if (req.user.role === 'CLIENT_USER') {
    const ownClientId = req.user.clientId;

    const suppliedClientId = req.body?.clientId ?? req.query?.clientId;
    if (suppliedClientId && String(suppliedClientId) !== String(ownClientId)) {
      return res.status(403).json({ error: 'Forbidden' });
    }

    req.tenantFilter = { clientId: new Types.ObjectId(ownClientId) };
  } else {
    // AGENCY_ADMIN: unscoped by default, or explicitly scoped via ?clientId=
    req.tenantFilter = req.query?.clientId ? { clientId: new Types.ObjectId(req.query.clientId) } : {};
  }

  next();
}

module.exports = { tenantScope };
