const Client = require('../models/Client.model');

// Shapes the public-facing user profile sent to the frontend, resolving the
// client's company name separately from the raw ObjectId used to sign JWTs —
// keeps token-signing untouched by this lookup.
async function buildUserProfile(user) {
  let clientName = null;
  if (user.role === 'CLIENT_USER' && user.clientId) {
    const client = await Client.findById(user.clientId).select('name');
    clientName = client?.name ?? null;
  }

  return {
    id: user._id,
    email: user.email,
    fullName: user.fullName,
    role: user.role,
    clientId: user.clientId,
    clientName,
  };
}

module.exports = { buildUserProfile };
