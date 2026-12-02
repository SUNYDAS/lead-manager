const jwt = require('jsonwebtoken');

function signAccessToken(user) {
  return jwt.sign(
    { userId: user._id.toString(), role: user.role, clientId: user.clientId ? user.clientId.toString() : null },
    process.env.JWT_ACCESS_SECRET,
    { expiresIn: process.env.JWT_ACCESS_EXPIRY || '15m' }
  );
}

// Impersonation rides on a normal access token so every existing route keeps
// working unchanged: role and clientId are the impersonated user’s, which is
// what tenantScope reads. The extra claims are what make it revocable and
// traceable -- viewAs marks the session read-only, impersonatorId names the
// admin actually behind the keyboard, and auditId ties it to its log entry.
// Deliberately short-lived: an impersonated session should not outlive the
// support task that opened it, and there is no refresh cookie to extend it.
function signViewAsToken(targetUser, { impersonatorId, auditId }) {
  return jwt.sign(
    {
      userId: targetUser._id.toString(),
      role: targetUser.role,
      clientId: targetUser.clientId ? targetUser.clientId.toString() : null,
      viewAs: true,
      impersonatorId: impersonatorId.toString(),
      auditId: auditId ? auditId.toString() : null,
    },
    process.env.JWT_ACCESS_SECRET,
    { expiresIn: process.env.JWT_VIEW_AS_EXPIRY || '30m' }
  );
}

function signRefreshToken(user) {
  return jwt.sign(
    { userId: user._id.toString() },
    process.env.JWT_REFRESH_SECRET,
    { expiresIn: process.env.JWT_REFRESH_EXPIRY || '7d' }
  );
}

function verifyAccessToken(token) {
  return jwt.verify(token, process.env.JWT_ACCESS_SECRET);
}

function verifyRefreshToken(token) {
  return jwt.verify(token, process.env.JWT_REFRESH_SECRET);
}

module.exports = { signAccessToken, signViewAsToken, signRefreshToken, verifyAccessToken, verifyRefreshToken };
