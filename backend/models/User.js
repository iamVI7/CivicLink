const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const userSchema = new mongoose.Schema({
  name: {
    type: String,
    required: true,
    trim: true
  },

  email: {
    type: String,
    required: true,
    unique: true,
    lowercase: true,
    trim: true
  },

  password: {
    type: String,
    required: true
  },

  role: {
    type: String,
    enum: ['citizen', 'authority', 'admin'],
    default: 'citizen'
  },

  status: {
    type: String,
    enum: ['active', 'pending', 'suspended'],
    default: 'active'
  },

  phone: {
    type: String,
    trim: true
  },

  avatar: {
    type: String,
    default: null
  },

  failedLoginAttempts: { type: Number, default: 0 },
  lockUntil:           { type: Date,   default: null },

  // ─── Password Reset ───────────────────────────────────────
  resetPasswordToken:   { type: String, default: null },
  resetPasswordExpires: { type: Date,   default: null },

  // ─── Soft Delete ─────────────────────────────────────────
  isDeleted:   { type: Boolean, default: false },
  deletedAt:   { type: Date,    default: null  },

  // ─── Anonymous Mode ───────────────────────────────────────
  isAnonymous: { type: Boolean, default: false },

  // ─── Deactivation (temporary, self-reversible) ───────────
  isDeactivated:  { type: Boolean, default: false },
  deactivatedAt:  { type: Date,    default: null  },

}, { timestamps: true });


userSchema.pre('save', async function () {
  if (!this.isModified('password')) return;
  const salt = await bcrypt.genSalt(10);
  this.password = await bcrypt.hash(this.password, salt);
});

userSchema.methods.comparePassword = async function(candidatePassword) {
  return await bcrypt.compare(candidatePassword, this.password);
};

const User = mongoose.model('User', userSchema);
module.exports = User;