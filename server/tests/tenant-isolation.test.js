process.env.JWT_ACCESS_SECRET = 'test_access_secret';
process.env.JWT_REFRESH_SECRET = 'test_refresh_secret';

const mongoose = require('mongoose');
const jwt = require('jsonwebtoken');
const bcrypt = require('bcryptjs');
const request = require('supertest');
const { MongoMemoryServer } = require('mongodb-memory-server');

const { createApp } = require('../src/app');
const Client = require('../src/models/Client.model');
const User = require('../src/models/User.model');
const Lead = require('../src/models/Lead.model');
const { signAccessToken } = require('../src/utils/jwt.util');

let mongod;
let app;

let clientA, clientB;
let userA, userB, admin;
let leadA, leadB;
let tokenA, tokenB, tokenAdmin;

beforeAll(async () => {
  mongod = await MongoMemoryServer.create();
  await mongoose.connect(mongod.getUri());
  app = createApp();

  [clientA, clientB] = await Client.create([
    { name: 'Client A', apiKey: 'key-a' },
    { name: 'Client B', apiKey: 'key-b' },
  ]);

  const passwordHash = await bcrypt.hash('Password123!', 4);

  [userA, userB, admin] = await User.create([
    { email: 'a@clienta.com', passwordHash, role: 'CLIENT_USER', clientId: clientA._id },
    { email: 'b@clientb.com', passwordHash, role: 'CLIENT_USER', clientId: clientB._id },
    { email: 'admin@agency.com', passwordHash, role: 'AGENCY_ADMIN', clientId: null },
  ]);

  [leadA, leadB] = await Lead.create([
    { clientId: clientA._id, fullName: 'Lead A', email: 'lead@a.com', status: 'Pending' },
    { clientId: clientB._id, fullName: 'Lead B', email: 'lead@b.com', status: 'Pending' },
  ]);

  tokenA = signAccessToken(userA);
  tokenB = signAccessToken(userB);
  tokenAdmin = signAccessToken(admin);
});

afterAll(async () => {
  await mongoose.disconnect();
  await mongod.stop();
});

describe('tenant isolation', () => {
  test('CLIENT_USER can read their own lead', async () => {
    const res = await request(app)
      .get(`/api/v1/leads/${leadA._id}`)
      .set('Authorization', `Bearer ${tokenA}`);

    expect(res.status).toBe(200);
    expect(res.body.email).toBe('lead@a.com');
  });

  test('CLIENT_USER gets 404 (not 403) reading another tenant\'s lead by id', async () => {
    const res = await request(app)
      .get(`/api/v1/leads/${leadB._id}`)
      .set('Authorization', `Bearer ${tokenA}`);

    expect(res.status).toBe(404);
  });

  test('CLIENT_USER gets 404 updating another tenant\'s lead status', async () => {
    const res = await request(app)
      .patch(`/api/v1/leads/${leadB._id}/status`)
      .set('Authorization', `Bearer ${tokenA}`)
      .send({ status: 'In Process' });

    expect(res.status).toBe(404);

    const untouched = await Lead.findById(leadB._id);
    expect(untouched.status).toBe('Pending');
  });

  test('CLIENT_USER list only returns their own tenant\'s leads', async () => {
    const res = await request(app)
      .get('/api/v1/leads')
      .set('Authorization', `Bearer ${tokenA}`);

    expect(res.status).toBe(200);
    expect(res.body.leads).toHaveLength(1);
    expect(res.body.leads[0]._id).toBe(String(leadA._id));
    expect(res.body.total).toBe(1);
  });

  test('CLIENT_USER is blocked (403) when trying to override clientId via query string', async () => {
    const res = await request(app)
      .get(`/api/v1/leads?clientId=${clientB._id}`)
      .set('Authorization', `Bearer ${tokenA}`);

    expect(res.status).toBe(403);
  });

  test('AGENCY_ADMIN can read leads across both tenants', async () => {
    const resA = await request(app)
      .get(`/api/v1/leads/${leadA._id}`)
      .set('Authorization', `Bearer ${tokenAdmin}`);
    const resB = await request(app)
      .get(`/api/v1/leads/${leadB._id}`)
      .set('Authorization', `Bearer ${tokenAdmin}`);

    expect(resA.status).toBe(200);
    expect(resB.status).toBe(200);
  });

  test('a token with a tampered signature is rejected with 401', async () => {
    const forged = jwt.sign(
      { userId: userA._id.toString(), role: 'CLIENT_USER', clientId: clientB._id.toString() },
      'wrong_secret'
    );

    const res = await request(app)
      .get('/api/v1/leads')
      .set('Authorization', `Bearer ${forged}`);

    expect(res.status).toBe(401);
  });

  test('CLIENT_USER cannot reach agency-admin-only client management routes', async () => {
    const res = await request(app)
      .get('/api/v1/clients')
      .set('Authorization', `Bearer ${tokenA}`);

    expect(res.status).toBe(403);
  });
});
