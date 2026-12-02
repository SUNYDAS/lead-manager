const { verifyAccessToken } = require('../utils/jwt.util');

function requireAuth(req, res, next) {
  const header = req.headers.authorization || '';
  const [scheme, token] = header.split(' ');

  if (scheme !== 'Bearer' || !token) {
    return res.status(401).json({ error: 'Missing or malformed Authorization header' });
  }

  try {
    const payload = verifyAccessToken(token);
    req.user = {
      userId: payload.userId,
      role: payload.role,
      clientId: payload.clientId,
      viewAs: Boolean(payload.viewAs),
      impersonatorId: payload.impersonatorId || null,
      auditId: payload.auditId || null,
    };

    // Impersonation is read-only, and this is the single place every
    // authenticated route passes through -- enforcing it per-router would mean
    // a new write route could silently opt out of it. The one POST that must
    // still work is /auth/view-as/end, which verifies its own token instead of
    // coming through here.
    if (req.user.viewAs && req.method !== 'GET' && req.method !== 'HEAD') {
      return res.status(403).json({
        error: 'Read-only while viewing as a client — exit to make changes as yourself',
      });
    }

    next();
  } catch (err) {
    return res.status(401).json({ error: 'Invalid or expired token' });
  }
}

module.exports = { requireAuth };
