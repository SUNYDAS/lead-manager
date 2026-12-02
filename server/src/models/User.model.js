const { Schema, model } = require('mongoose');

const userSchema = new Schema(
  {
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    passwordHash: { type: String, required: true },
    fullName: { type: String, trim: true },
    role: { type: String, enum: ['AGENCY_ADMIN', 'CLIENT_USER'], required: true },
    clientId: { type: Schema.Types.ObjectId, ref: 'Client', default: null },
  },
  { timestamps: { createdAt: 'createdAt', updatedAt: false } }
);

// A CLIENT_USER must belong to a client; an AGENCY_ADMIN must not.
userSchema.pre('validate', function enforceRoleTenantInvariant(next) {
  if (this.role === 'CLIENT_USER' && !this.clientId) {
    return next(new Error('CLIENT_USER accounts must have a clientId'));
  }
  if (this.role === 'AGENCY_ADMIN' && this.clientId) {
    return next(new Error('AGENCY_ADMIN accounts must not have a clientId'));
  }
  next();
});

module.exports = model('User', userSchema);
