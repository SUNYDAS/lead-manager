// One-off seed: 5 dummy leads for the demo tenant, spread across statuses
// so the list filters and stats endpoint have something to show.
require('dotenv').config();

const mongoose = require('mongoose');
const Client = require('./src/models/Client.model');
const Lead = require('./src/models/Lead.model');

const CLIENT_NAME = 'Acme Realty';

function daysFromNow(n) {
  const d = new Date();
  d.setDate(d.getDate() + n);
  return d;
}

const LEADS = [
  {
    formName: 'Homepage Enquiry',
    fullName: 'Priya Sharma',
    email: 'priya.sharma@example.com',
    phone: '+91 98200 11223',
    status: 'New',
    sourceUrl: 'https://acmerealty.example.com/',
    followUpDate: daysFromNow(2),
    customFields: { budget: '80L - 1Cr', locality: 'Bandra West' },
  },
  {
    formName: 'Site Visit Request',
    fullName: 'Rahul Mehta',
    email: 'rahul.mehta@example.com',
    phone: '+91 98111 44556',
    status: 'Contacted',
    sourceUrl: 'https://acmerealty.example.com/projects/skyline',
    followUpDate: daysFromNow(1),
    customFields: { budget: '1.5Cr - 2Cr', locality: 'Powai' },
  },
  {
    formName: 'Brochure Download',
    fullName: 'Ananya Iyer',
    email: 'ananya.iyer@example.com',
    phone: '+91 99400 77889',
    status: 'Qualified',
    sourceUrl: 'https://acmerealty.example.com/projects/meridian',
    followUpDate: daysFromNow(5),
    customFields: { budget: '2Cr+', locality: 'Worli' },
  },
  {
    formName: 'Homepage Enquiry',
    fullName: 'Vikram Nair',
    email: 'vikram.nair@example.com',
    phone: '+91 97300 22114',
    status: 'Converted',
    sourceUrl: 'https://acmerealty.example.com/',
    followUpDate: null,
    customFields: { budget: '1Cr - 1.5Cr', locality: 'Andheri East' },
  },
  {
    formName: 'Contact Us',
    fullName: 'Sneha Kulkarni',
    email: 'sneha.kulkarni@example.com',
    phone: '+91 90040 66332',
    status: 'Junk',
    sourceUrl: 'https://acmerealty.example.com/contact',
    followUpDate: null,
    customFields: {},
  },
];

async function main() {
  await mongoose.connect(process.env.MONGO_URI);

  const client = await Client.findOne({ name: CLIENT_NAME });
  if (!client) {
    throw new Error(`Client "${CLIENT_NAME}" not found — run seed-admin.js first`);
  }

  for (const lead of LEADS) {
    const existing = await Lead.findOne({ clientId: client._id, email: lead.email });
    if (existing) {
      console.log(`[seed] lead exists, skipping: ${lead.fullName}`);
      continue;
    }
    await Lead.create({ ...lead, clientId: client._id });
    console.log(`[seed] lead created: ${lead.fullName} (${lead.status})`);
  }

  const total = await Lead.countDocuments({ clientId: client._id });
  console.log(`[seed] total leads for ${CLIENT_NAME}: ${total}`);

  await mongoose.disconnect();
}

main().catch((err) => {
  console.error('[seed] failed', err);
  process.exit(1);
});
