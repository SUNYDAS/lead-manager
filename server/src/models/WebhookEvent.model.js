const { Schema, model } = require('mongoose');

const webhookEventSchema = new Schema({
  clientId: { type: Schema.Types.ObjectId, ref: 'Client', required: true, index: true },
  rawPayload: { type: Object, required: true },
  status: { type: String, enum: ['pending', 'processed', 'failed'], default: 'pending', index: true },
  errorMessage: { type: String },
  receivedAt: { type: Date, default: Date.now },
});

module.exports = model('WebhookEvent', webhookEventSchema);
