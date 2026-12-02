// One-off migration for the status taxonomy change and phone normalization.
//
// Status: the five-value vocabulary (New/Contacted/Qualified/Converted/Junk)
// collapses to four. Qualified and Contacted both mean "being worked", and
// Converted is the only terminal success — so the distinction between them is
// lost here deliberately, as agreed.
//
// Phones: every stored number is re-parsed into E.164 with a display form.
// Invalid ones are kept verbatim and marked so the UI can flag them.
require('dotenv').config();

const mongoose = require('mongoose');
const Lead = require('./src/models/Lead.model');
const { normalizePhone } = require('./src/utils/phone.util');

const STATUS_MAP = {
  New: 'Pending',
  Contacted: 'In Process',
  Qualified: 'In Process',
  Converted: 'Closed',
  Junk: 'Junk',
};

async function main() {
  await mongoose.connect(process.env.MONGO_URI);
  const leads = mongoose.connection.collection('leads');

  let statusChanged = 0;
  for (const [from, to] of Object.entries(STATUS_MAP)) {
    if (from === to) continue;
    const res = await leads.updateMany({ status: from }, { $set: { status: to } });
    if (res.modifiedCount) {
      console.log(`[migrate] status ${from} -> ${to}: ${res.modifiedCount}`);
      statusChanged += res.modifiedCount;
    }
  }

  // Read through the raw collection so documents with the old shape don't trip
  // schema validation on the way in.
  const cursor = leads.find({ phone: { $nin: [null, ''] } });
  let normalized = 0;
  let invalid = 0;

  while (await cursor.hasNext()) {
    const lead = await cursor.next();
    const result = normalizePhone(lead.phone);

    await leads.updateOne(
      { _id: lead._id },
      {
        $set: {
          ...result,
          phoneRaw: result.phone !== lead.phone ? lead.phone : (lead.phoneRaw ?? null),
        },
      }
    );

    if (result.phoneValid) normalized += 1;
    else invalid += 1;
  }

  console.log(`[migrate] statuses updated: ${statusChanged}`);
  console.log(`[migrate] phones normalized: ${normalized}, kept as invalid: ${invalid}`);

  await mongoose.disconnect();
}

main().catch((err) => {
  console.error('[migrate] failed', err);
  process.exit(1);
});
