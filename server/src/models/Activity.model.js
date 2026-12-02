const { Schema, model } = require('mongoose');

const activitySchema = new Schema({
  leadId: { type: Schema.Types.ObjectId, ref: 'Lead', required: true, index: true },
  userId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  type: { type: String, enum: ['status_change', 'note', 'follow_up'], required: true },
  body: { type: String, trim: true },
  createdAt: { type: Date, default: Date.now },
});

// Activity (notes + status-change history) auto-expires 30 days after
// creation — MongoDB's TTL monitor sweeps expired docs in the background.
activitySchema.index({ createdAt: 1 }, { expireAfterSeconds: 60 * 60 * 24 * 30 });

module.exports = model('Activity', activitySchema);
