const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const soulSchema = new mongoose.Schema({
  empathy: { type: Number, default: 50, min: 0, max: 100 },
  curiosity: { type: Number, default: 50, min: 0, max: 100 },
  humor: { type: Number, default: 50, min: 0, max: 100 },
  seriousness: { type: Number, default: 50, min: 0, max: 100 },
  creativity: { type: Number, default: 50, min: 0, max: 100 },
}, { _id: false });

const userSchema = new mongoose.Schema({
  email: { type: String, required: true, unique: true },
  passwordHash: { type: String, required: true },
  assistantName: { type: String, default: 'AURA' },
  avatarUrl: { type: String, default: '' },
  soulData: { type: soulSchema, default: () => ({}) },
  voiceProfile: {
    voiceName: { type: String, default: '' },
    speed: { type: Number, default: 1 },
    pitch: { type: Number, default: 1 },
  },
  conversationStyle: { type: String, enum: ['professional', 'casual', 'playful', 'academic'], default: 'casual' },
  theme: { type: String, default: 'default' },
}, { timestamps: true });

userSchema.methods.comparePassword = function (candidate) {
  return bcrypt.compare(candidate, this.passwordHash);
};

const User = mongoose.model('User', userSchema);
module.exports = User;
