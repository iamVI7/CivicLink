const mongoose = require('mongoose');

const issueSchema = new mongoose.Schema({
  title: {
    type: String,
    required: true,
    trim: true
  },
  description: {
    type: String,
    required: true
  },
  category: {
    type: String,
    enum: ['pothole', 'garbage', 'streetlight', 'waterlogging', 'encroachment', 'other'],
    required: true
  },
  status: {
    type: String,
    enum: ['reported', 'in-progress', 'resolved', 'closed'],
    default: 'reported'
  },
  // ★ NEW: timestamp set automatically when status changes to 'resolved'
  resolvedAt: {
    type: Date,
    default: null,
  },
  location: {
    type: {
      type: String,
      enum: ['Point'],
      required: true
    },
    coordinates: {
      type: [Number],
      required: true,
      validate: {
        validator: function(coords) {
          return coords.length === 2 &&
                 coords[0] >= -180 && coords[0] <= 180 &&
                 coords[1] >= -90  && coords[1] <= 90;
        },
        message: 'Invalid coordinates'
      }
    }
  },
  address: {
    type: String,
    required: true
  },
  photos: [{
    url: String,
    publicId: String
  }],
  upvotes: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  }],
  upvoteCount: {
    type: Number,
    default: 0
  },
  createdBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  }
}, {
  timestamps: true
});

issueSchema.index({ location: '2dsphere' });

issueSchema.virtual('upvoteCountVirtual').get(function() {
  return this.upvotes.length;
});

module.exports = mongoose.model('Issue', issueSchema);