// One-off seed: creates the first AGENCY_ADMIN (which the API itself cannot
// create, since POST /users requires an authenticated admin already) plus a
// demo client tenant and its CLIENT_USER login.
require('dotenv').config();

const crypto = require('crypto');
const bcrypt = require('bcryptjs');
const mongoose = require('mongoose');
const Client = require('./src/models/Client.model');
const User = require('./src/models/User.model');

const ROUNDS = Number(process.env.BCRYPT_SALT_ROUNDS || 12);

const ADMIN = { email: 'admin@leadmanager.local', password: 'Admin@12345', fullName: 'Agency Admin' };
const CLIENT = {
  name: 'Acme Realty',
  email: 'client@acme.local',
  password: 'Client@12345',
  fullName: 'Acme User',
  // Gates copying the API key, status changes and row actions in the admin panel.
  accessKey: 'Access@12345',
};

async function upsertUser({ email, password, fullName, role, clientId = null }) {
  const passwordHash = await bcrypt.hash(password, ROUNDS);
  const existing = await User.findOne({ email });
  if (existing) {
    existing.passwordHash = passwordHash;
    existing.fullName = fullName;
    existing.role = role;
    existing.clientId = clientId;
    await existing.save();
    return { user: existing, created: false };
  }
  const user = await User.create({ email, passwordHash, fullName, role, clientId });
  return { user, created: true };
}

async function main() {
  await mongoose.connect(process.env.MONGO_URI);

  const admin = await upsertUser({ ...ADMIN, role: 'AGENCY_ADMIN', clientId: null });
  console.log(`[seed] AGENCY_ADMIN ${admin.created ? 'created' : 'updated'}: ${ADMIN.email}`);

  let client = await Client.findOne({ name: CLIENT.name });
  if (!client) {
    client = await Client.create({
      name: CLIENT.name,
      apiKey: crypto.randomBytes(32).toString('hex'),
      accessKeyHash: await bcrypt.hash(CLIENT.accessKey, ROUNDS),
    });
    console.log(`[seed] Client created: ${client.name} (${client._id})`);
  } else {
    if (!client.accessKeyHash) {
      client.accessKeyHash = await bcrypt.hash(CLIENT.accessKey, ROUNDS);
      await client.save();
    }
    console.log(`[seed] Client exists: ${client.name} (${client._id})`);
  }

  const clientUser = await upsertUser({
    email: CLIENT.email,
    password: CLIENT.password,
    fullName: CLIENT.fullName,
    role: 'CLIENT_USER',
    clientId: client._id,
  });
  console.log(`[seed] CLIENT_USER ${clientUser.created ? 'created' : 'updated'}: ${CLIENT.email}`);

  await mongoose.disconnect();
}

main().catch((err) => {
  console.error('[seed] failed', err);
  process.exit(1);
});
