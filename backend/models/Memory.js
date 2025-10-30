// backend/models/Memory.js
const mongoose = require('mongoose');

const memorySchema = new mongoose.Schema({
  title: {
    type: String,
    required: [true, 'Memory title is required'],
  },
  description: {
    type: String,
  },
  fileId: {
    type: mongoose.Schema.Types.ObjectId,
    required: [true, 'File reference is required'],
  },
  uploadDate: {
    type: Date,
    default: Date.now,
  },
  unlockDate: {
    type: Date,
    required: [true, 'Unlock date is required'],
  },
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
  },
});

const Memory = mongoose.model('Memory', memorySchema);
module.exports = Memory;
