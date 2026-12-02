const { Schema, model } = require('mongoose');

// The five lifecycle states an agency puts a tenant through. 'active' stays
// first so it remains the default for newly created clients.
const CLIENT_STATUSES = ['active', 'paused', 'suspended', 'trial', 'onboarding'];

// Which of those still accept inbound leads. Pausing or suspending a client is
// the lever that stops the flow; trial and onboarding tenants are mid-setup and
// very much need their forms to work.
const INGEST_STATUSES = ['active', 'trial', 'onboarding'];

const clientSchema = new Schema(
  {
    name: { type: String, required: true, trim: true },
    apiKey: { type: String, required: true, unique: true, index: true },
    status: { type: String, enum: CLIENT_STATUSES, default: 'active' },
    // Admin-chosen passphrase gating every sensitive action on this client.
    // Stored as a bcrypt hash: it is only ever verified, never read back.
    accessKeyHash: { type: String, default: null },
    // Stamped the first time an admin unlocks the key to hand it over. Every
    // other onboarding step is derived from data that already exists, so this
    // is the only piece of checklist state that has to be stored.
    apiKeyIssuedAt: { type: Date, default: null },
  },
  { timestamps: { createdAt: 'createdAt', updatedAt: false } }
);

// The API key is deliberately never serialised — not even to the agency admin,
// who has to unlock it with the access key to copy it. Server-side code still
// reads client.apiKey directly off the document; this only affects res.json().
clientSchema.set('toJSON', {
  transform(doc, ret) {
    delete ret.apiKey;
    ret.hasAccessKey = Boolean(ret.accessKeyHash);
    delete ret.accessKeyHash;
    return ret;
  },
});

const Client = model('Client', clientSchema);

module.exports = Client;
module.exports.CLIENT_STATUSES = CLIENT_STATUSES;
module.exports.INGEST_STATUSES = INGEST_STATUSES;
