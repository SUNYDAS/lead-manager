const bcrypt = require('bcryptjs');
const User = require('../models/User.model');
const Client = require('../models/Client.model');
const { buildUserProfile } = require('../utils/userProfile.util');

const SALT_ROUNDS = Number(process.env.BCRYPT_SALT_ROUNDS) || 12;

// AGENCY_ADMIN only: provisions a login for a client, or another agency admin.
async function createUser(req, res) {
  const { email, password, fullName, role, clientId } = req.body;

  if (!email || !password || !role) {
    return res.status(400).json({ error: 'email, password and role are required' });
  }
  if (!['AGENCY_ADMIN', 'CLIENT_USER'].includes(role)) {
    return res.status(400).json({ error: 'role must be AGENCY_ADMIN or CLIENT_USER' });
  }
  if (role === 'CLIENT_USER') {
    if (!clientId) {
      return res.status(400).json({ error: 'clientId is required for CLIENT_USER' });
    }
    const client = await Client.findById(clientId);
    if (!client) {
      return res.status(400).json({ error: 'clientId does not reference an existing client' });
    }
  }

  const existing = await User.findOne({ email: email.toLowerCase() });
  if (existing) {
    return res.status(409).json({ error: 'A user with that email already exists' });
  }

  const passwordHash = await bcrypt.hash(password, SALT_ROUNDS);
  const user = await User.create({
    email: email.toLowerCase(),
    passwordHash,
    fullName,
    role,
    clientId: role === 'CLIENT_USER' ? clientId : null,
  });

  res.status(201).json({
    id: user._id,
    email: user.email,
    fullName: user.fullName,
    role: user.role,
    clientId: user.clientId,
  });
}

async function getMe(req, res) {
  const user = await User.findById(req.user.userId);
  if (!user) {
    return res.status(404).json({ error: 'Not Found' });
  }
  res.json(await buildUserProfile(user));
}

module.exports = { createUser, getMe };
