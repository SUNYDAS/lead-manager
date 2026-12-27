process.env.JWT_ACCESS_SECRET = 'test_access_secret';
process.env.JWT_REFRESH_SECRET = 'test_refresh_secret';

const mongoose = require('mongoose');
const request = require('supertest');
const { MongoMemoryServer } = require('mongodb-memory-server');

const { createApp } = require('../src/app');
const Client = require('../src/models/Client.model');
const Lead = require('../src/models/Lead.model');
const WebhookEvent = require('../src/models/WebhookEvent.model');

let mongod;
let app;
let clientA, clientB, suspended;

const ENDPOINT = '/api/v1/webhooks/leads';

beforeAll(async () => {
  mongod = await MongoMemoryServer.create();
  await mongoose.connect(mongod.getUri());
  app = createApp();

  [clientA, clientB, suspended] = await Client.create([
    { name: 'Client A', apiKey: 'ingest-key-a' },
    { name: 'Client B', apiKey: 'ingest-key-b' },
    { name: 'Suspended Co', apiKey: 'ingest-key-suspended', status: 'suspended' },
  ]);
});

afterEach(async () => {
  await Lead.deleteMany({});
  await WebhookEvent.deleteMany({});
});

afterAll(async () => {
  await mongoose.disconnect();
  await mongod.stop();
});

describe('webhook auth', () => {
  test('rejects a request with no API key', async () => {
    const res = await request(app).post(ENDPOINT).send({ email: 'a@b.com' });
    expect(res.status).toBe(401);
    expect(await Lead.countDocuments({})).toBe(0);
  });

  test('rejects an unknown API key', async () => {
    const res = await request(app).post(ENDPOINT).set('X-API-Key', 'not-a-real-key').send({ email: 'a@b.com' });
    expect(res.status).toBe(401);
    expect(await Lead.countDocuments({})).toBe(0);
  });

  test('rejects a suspended client', async () => {
    const res = await request(app).post(ENDPOINT).set('X-API-Key', suspended.apiKey).send({ email: 'a@b.com' });
    expect(res.status).toBe(403);
    expect(await Lead.countDocuments({})).toBe(0);
  });

  // CF7 webhook plugins generally offer a URL field and nothing else, so the
  // key has to be able to travel in the query string.
  test('accepts the key as a query parameter', async () => {
    const res = await request(app)
      .post(`${ENDPOINT}?apiKey=${clientA.apiKey}`)
      .send({ 'your-email': 'query@example.com' });

    expect(res.status).toBe(201);
    expect(String((await Lead.findById(res.body.leadId)).clientId)).toBe(String(clientA._id));
  });

  test('rejects a bad query-parameter key', async () => {
    const res = await request(app).post(`${ENDPOINT}?apiKey=nope`).send({ 'your-email': 'x@y.com' });
    expect(res.status).toBe(401);
    expect(await Lead.countDocuments({})).toBe(0);
  });

  test('a repeated apiKey parameter is rejected rather than crashing', async () => {
    const res = await request(app)
      .post(`${ENDPOINT}?apiKey=${clientA.apiKey}&apiKey=${clientB.apiKey}`)
      .send({ 'your-email': 'x@y.com' });

    expect(res.status).toBe(401);
  });
});

describe('webhook ingestion', () => {
  test('creates a lead from a raw CF7 posted_data payload', async () => {
    const res = await request(app)
      .post(ENDPOINT)
      .set('X-API-Key', clientA.apiKey)
      .send({
        formName: 'Contact form 1',
        sourceUrl: 'https://acme.example.com/contact',
        fields: {
          'your-name': 'Priya Sharma',
          'your-email': 'priya@example.com',
          'your-phone': '+91 98200 11223',
          budget: '80L - 1Cr',
          _wpcf7: '431',
        },
      });

    expect(res.status).toBe(201);

    const lead = await Lead.findById(res.body.leadId);
    expect(lead.fullName).toBe('Priya Sharma');
    expect(lead.email).toBe('priya@example.com');
    // Stored canonically; the readable form rides along for display.
    expect(lead.phone).toBe('+919820011223');
    expect(lead.phoneDisplay).toBe('+91 98200 11223');
    expect(lead.phoneValid).toBe(true);
    expect(lead.status).toBe('Pending');
    expect(lead.formName).toBe('Contact form 1');
    expect(String(lead.clientId)).toBe(String(clientA._id));
  });

  test('keeps unmapped fields but drops CF7 internals', async () => {
    const res = await request(app)
      .post(ENDPOINT)
      .set('X-API-Key', clientA.apiKey)
      .send({
        fields: {
          'your-email': 'x@example.com',
          budget: '2Cr+',
          _wpcf7_unit_tag: 'wpcf7-f431-p12-o1',
        },
      });

    const lead = await Lead.findById(res.body.leadId);
    const custom = Object.fromEntries(lead.customFields);
    expect(custom.budget).toBe('2Cr+');
    expect(custom._wpcf7_unit_tag).toBeUndefined();
    // The email was promoted to its own column, so it isn't duplicated here.
    expect(custom['your-email']).toBeUndefined();
  });

  // The CF7 honeypot plugin injects a hidden field into posted_data. A human
  // leaves it blank; either way it must never surface on the lead.
  test('drops honeypot fields, empty or seeded', async () => {
    const res = await request(app)
      .post(ENDPOINT)
      .set('X-API-Key', clientA.apiKey)
      .send({
        fields: {
          'your-name': 'Real Human',
          'your-email': 'human@example.com',
          'honeypot-123': '',
          honeypot: 'seeded-token-value',
          'hp-check': 'xyz',
          budget: '75L',
        },
      });

    expect(res.status).toBe(201);
    const custom = Object.fromEntries((await Lead.findById(res.body.leadId)).customFields);
    expect(custom['honeypot-123']).toBeUndefined();
    expect(custom.honeypot).toBeUndefined();
    expect(custom['hp-check']).toBeUndefined();
    // The genuine field alongside it still comes through.
    expect(custom.budget).toBe('75L');
  });

  // A real form in use: [your-name][email][number][brand-name][message].
  // 'number' as the phone and 'email' unprefixed are both easy to miss.
  test('maps a live form using your-name / email / number', async () => {
    const res = await request(app)
      .post(`${ENDPOINT}?apiKey=${clientA.apiKey}`)
      .type('form')
      .send({
        'your-name': 'Ravi Desai',
        email: 'ravi.desai@example.com',
        number: '+91 99887 76655',
        'brand-name': 'Desai Interiors',
        message: 'Looking for a 2BHK in Thane',
      });

    expect(res.status).toBe(201);
    const lead = await Lead.findById(res.body.leadId);
    expect(lead.fullName).toBe('Ravi Desai');
    expect(lead.email).toBe('ravi.desai@example.com');
    expect(lead.phone).toBe('+919988776655');
    expect(lead.phoneDisplay).toBe('+91 99887 76655');

    // The two genuinely custom fields survive; none of the mapped ones repeat.
    const custom = Object.fromEntries(lead.customFields);
    expect(custom['brand-name']).toBe('Desai Interiors');
    expect(custom.message).toBe('Looking for a 2BHK in Thane');
    expect(custom.number).toBeUndefined();
    expect(custom.email).toBeUndefined();
  });

  test("a field like 'number-of-rooms' is not mistaken for a phone", async () => {
    const res = await request(app)
      .post(`${ENDPOINT}?apiKey=${clientA.apiKey}`)
      .type('form')
      .send({ email: 'rooms@example.com', 'number-of-rooms': '3' });

    const lead = await Lead.findById(res.body.leadId);
    expect(lead.phone).toBeFalsy();
    expect(Object.fromEntries(lead.customFields)['number-of-rooms']).toBe('3');
  });

  describe('fallback matching for unusual field names', () => {
    const post = (fields) =>
      request(app).post(`${ENDPOINT}?apiKey=${clientA.apiKey}`).send({ form_id: '55', fields });

    test('maps contact_email / phone_no / contact_name', async () => {
      const res = await post({ contact_name: 'Meera Iyer', contact_email: 'meera@example.com', phone_no: '98200 12345' });

      expect(res.status).toBe(201);
      const lead = await Lead.findById(res.body.leadId);
      expect(lead.fullName).toBe('Meera Iyer');
      expect(lead.email).toBe('meera@example.com');
      expect(lead.phone).toBe('+919820012345');
      expect(Object.keys(Object.fromEntries(lead.customFields))).toEqual([]);
    });

    test('maps Elementor-style field ids and "Mobile Number" labels', async () => {
      const res = await post({ 'form_fields[name]': 'Arjun', 'E-mail Address': 'arjun@example.com', 'Mobile Number': '+91 99887 76655' });

      const lead = await Lead.findById(res.body.leadId);
      expect(lead.fullName).toBe('Arjun');
      expect(lead.email).toBe('arjun@example.com');
      expect(lead.phone).toBe('+919988776655');
    });

    test('joins first and last name into the full name', async () => {
      const res = await post({ 'first-name': 'Neha', 'last-name': 'Kapoor', email: 'neha@example.com' });

      const lead = await Lead.findById(res.body.leadId);
      expect(lead.fullName).toBe('Neha Kapoor');
      expect(Object.fromEntries(lead.customFields)['last-name']).toBeUndefined();
    });

    test('finds an email by its value when the field name gives no hint', async () => {
      const res = await post({ 'your-name': 'Odd Form', 'field-3': 'odd@example.com', message: 'hi' });

      expect(res.status).toBe(201);
      expect((await Lead.findById(res.body.leadId)).email).toBe('odd@example.com');
    });

    test('does not take a brand name, budget or yes/no checkbox for contact details', async () => {
      const res = await post({
        'brand-name': 'Desai Interiors',
        budget: '2500000',
        'email-updates': 'yes',
        'mobile-app': 'no',
        'your-email': 'real@example.com',
      });

      const lead = await Lead.findById(res.body.leadId);
      expect(lead.fullName).toBeFalsy();
      expect(lead.email).toBe('real@example.com');
      expect(lead.phone).toBeFalsy();
      const custom = Object.fromEntries(lead.customFields);
      expect(custom['brand-name']).toBe('Desai Interiors');
      expect(custom.budget).toBe('2500000');
      expect(custom['email-updates']).toBe('yes');
    });

    test('still rejects when no field holds a usable email or phone', async () => {
      const res = await post({ contact_name: 'Nobody', 'phone-preference': 'evening', budget: '50000' });
      expect(res.status).toBe(422);
    });
  });

  // The two real forms in use, as their plugin actually posts them.
  test('labels leads by form_id so different forms are distinguishable', async () => {
    const a = await request(app)
      .post(`${ENDPOINT}?apiKey=${clientA.apiKey}`)
      .send({ form_id: '1918', fields: { 'your-name': 'A', email: 'a@example.com', number: '111' } });

    const b = await request(app)
      .post(`${ENDPOINT}?apiKey=${clientA.apiKey}`)
      .send({ form_id: '7023', fields: { 'your-name': 'B', 'your-email': 'b@example.com' } });

    expect((await Lead.findById(a.body.leadId)).formName).toBe('Form #1918');
    expect((await Lead.findById(b.body.leadId)).formName).toBe('Form #7023');
  });

  test('an explicit form title beats the numeric id', async () => {
    const res = await request(app)
      .post(`${ENDPOINT}?apiKey=${clientA.apiKey}`)
      .send({ form_id: '1918', formName: 'Homepage Enquiry', fields: { email: 'x@example.com' } });

    expect((await Lead.findById(res.body.leadId)).formName).toBe('Homepage Enquiry');
  });

  test('keeps a visitor-entered url as a field and drops popup-plugin internals', async () => {
    const res = await request(app)
      .post(`${ENDPOINT}?apiKey=${clientA.apiKey}`)
      .send({
        form_id: '7023',
        fields: {
          'your-name': 'Popup Lead',
          'your-email': 'popup@example.com',
          'your-phone': '+91 90000 11111',
          url: 'https://sandoradigital.com/pricing',
          pum_form_popup_id: '4412',
        },
      });

    const lead = await Lead.findById(res.body.leadId);
    expect(lead.sourceUrl).toBe('');
    expect(lead.phone).toBe('+919000011111');
    expect(lead.phoneDisplay).toBe('+91 90000 11111');

    const custom = Object.fromEntries(lead.customFields);
    expect(custom.url).toBe('https://sandoradigital.com/pricing');
    expect(custom.pum_form_popup_id).toBeUndefined();
  });

  test('a dedicated page-url field wins over a visitor-entered url field', async () => {
    const res = await request(app)
      .post(`${ENDPOINT}?apiKey=${clientA.apiKey}`)
      .send({
        form_id: '7023',
        fields: {
          'your-name': 'Audit Lead',
          'your-email': 'audit@example.com',
          url: 'https://www.visitor-site.example/',
          'page-url': 'https://sandoradigital.com/free-website-audit/',
        },
      });

    const lead = await Lead.findById(res.body.leadId);
    expect(lead.sourceUrl).toBe('https://sandoradigital.com/free-website-audit/');

    const custom = Object.fromEntries(lead.customFields);
    expect(custom.url).toBe('https://www.visitor-site.example/');
    expect(custom['page-url']).toBeUndefined();
  });

  test('joins multi-value fields such as checkboxes', async () => {
    const res = await request(app)
      .post(ENDPOINT)
      .set('X-API-Key', clientA.apiKey)
      .send({ fields: { 'your-email': 'x@example.com', interests: ['Villa', 'Apartment'] } });

    const lead = await Lead.findById(res.body.leadId);
    expect(Object.fromEntries(lead.customFields).interests).toBe('Villa, Apartment');
  });

  test('accepts a flat body with no fields wrapper', async () => {
    const res = await request(app)
      .post(ENDPOINT)
      .set('X-API-Key', clientA.apiKey)
      .send({ 'your-name': 'Flat Bob', 'your-email': 'bob@example.com' });

    expect(res.status).toBe(201);
    expect((await Lead.findById(res.body.leadId)).fullName).toBe('Flat Bob');
  });

  test('accepts form-encoded submissions', async () => {
    const res = await request(app)
      .post(ENDPOINT)
      .set('X-API-Key', clientA.apiKey)
      .type('form')
      .send({ 'your-name': 'Form Encoded', 'your-email': 'fe@example.com' });

    expect(res.status).toBe(201);
    expect((await Lead.findById(res.body.leadId)).fullName).toBe('Form Encoded');
  });

  // The exact shape a plugin posts: flat, form-encoded, key in the URL.
  test('handles a plugin-style flat form-encoded post with a query key', async () => {
    const res = await request(app)
      .post(`${ENDPOINT}?apiKey=${clientA.apiKey}`)
      .type('form')
      .send({ 'your-name': 'Plugin Style', 'your-email': 'plugin@example.com', 'your-subject': 'Site enquiry' });

    expect(res.status).toBe(201);
    const lead = await Lead.findById(res.body.leadId);
    expect(lead.fullName).toBe('Plugin Style');
    expect(lead.email).toBe('plugin@example.com');
    expect(Object.fromEntries(lead.customFields)['your-subject']).toBe('Site enquiry');
  });

  test('rejects a submission with no email and no phone', async () => {
    const res = await request(app)
      .post(ENDPOINT)
      .set('X-API-Key', clientA.apiKey)
      .send({ fields: { 'your-name': 'No Contact Details' } });

    expect(res.status).toBe(422);
    expect(await Lead.countDocuments({})).toBe(0);
    // The unusable submission is still retained for inspection.
    const event = await WebhookEvent.findById(res.body.eventId);
    expect(event.status).toBe('failed');
  });

  test('records the raw payload for every accepted submission', async () => {
    const res = await request(app)
      .post(ENDPOINT)
      .set('X-API-Key', clientA.apiKey)
      .send({ fields: { 'your-email': 'raw@example.com' } });

    const event = await WebhookEvent.findById(res.body.eventId);
    expect(event.status).toBe('processed');
    expect(event.rawPayload.fields['your-email']).toBe('raw@example.com');
    expect(String(event.clientId)).toBe(String(clientA._id));
  });
});

describe('webhook tenant scoping', () => {
  test("a key only ever creates leads for its own client", async () => {
    await request(app).post(ENDPOINT).set('X-API-Key', clientB.apiKey).send({ email: 'b@example.com' });

    expect(await Lead.countDocuments({ clientId: clientA._id })).toBe(0);
    expect(await Lead.countDocuments({ clientId: clientB._id })).toBe(1);
  });

  test('a clientId in the body cannot redirect the lead to another tenant', async () => {
    const res = await request(app)
      .post(ENDPOINT)
      .set('X-API-Key', clientB.apiKey)
      .send({ clientId: String(clientA._id), email: 'spoof@example.com' });

    expect(res.status).toBe(201);
    expect(String((await Lead.findById(res.body.leadId)).clientId)).toBe(String(clientB._id));
  });
});
