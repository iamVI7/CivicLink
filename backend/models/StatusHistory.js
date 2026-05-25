const mongoose = require('mongoose');

const statusHistorySchema = new mongoose.Schema({
  issue: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Issue',
    required: true
  },
  oldStatus: {
    type: String,
    enum: ['reported', 'in-progress', 'resolved', 'closed']
  },
  newStatus: {
    type: String,
    enum: ['reported', 'in-progress', 'resolved', 'closed'],
    required: true
  },
  changedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  comment: String
}, {
  timestamps: true
});

module.exports = mongoose.model('StatusHistory', statusHistorySchema);