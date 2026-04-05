const mongoose = require('mongoose');

const memorySchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  category: { type: String, enum: ['personal', 'family', 'work', 'preferences'], default: 'personal' },
  key: { type: String, required: true },
  value: { type: String, required: true },
}, { timestamps: true });

memorySchema.index({ userId: 1, key: 1 }, { unique: true });

const Memory = mongoose.model('Memory', memorySchema);
module.exports = Memory;
