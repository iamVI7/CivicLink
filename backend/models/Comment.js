const mongoose = require('mongoose');

const commentSchema = new mongoose.Schema({
  content: {
    type: String,
    required: true,
    trim: true,
    maxlength: 2000
  },

  issueId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Issue',
    required: true,
    index: true
  },

  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
    index: true
  },

  parentCommentId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Comment',
    default: null,
    index: true // ✅ kept (single-field index for replies)
  },

  isPinned: {
    type: Boolean,
    default: false
  },

  pinnedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    default: null
  },

  mentions: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  }],

  likes: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  }],

  isEdited: {
    type: Boolean,
    default: false
  },

  editHistory: [{
    content: String,
    editedAt: Date
  }],

  isDeleted: {
    type: Boolean,
    default: false
  },

  deletedAt: Date

}, {
  timestamps: true,
  toJSON: { virtuals: true },
  toObject: { virtuals: true }
});


// =======================
// 🔹 Virtuals
// =======================

// Like count (derived)
commentSchema.virtual('likeCount').get(function () {
  return this.likes.length;
});

// Replies (threaded comments)
commentSchema.virtual('replies', {
  ref: 'Comment',
  localField: '_id',
  foreignField: 'parentCommentId',
  match: { isDeleted: false },
  options: { sort: { createdAt: 1 } }
});


// =======================
// 🔹 Indexes (Optimized)
// =======================

// Main query optimization (issue comments + pinned + sorting)
commentSchema.index({ issueId: 1, isPinned: -1, createdAt: -1 });

// 🔥 NEW: Optimized threaded query index
commentSchema.index({ issueId: 1, parentCommentId: 1, createdAt: 1 });

// ❌ REMOVED duplicate:
// commentSchema.index({ parentCommentId: 1 });


// =======================
// 🔹 Middleware
// =======================

// Ensure only one pinned comment per issue
commentSchema.pre('save', async function () {
  if (this.isPinned) {
    const Comment = mongoose.model('Comment');

    await Comment.updateMany(
      {
        issueId: this.issueId,
        _id: { $ne: this._id }
      },
      {
        isPinned: false,
        pinnedBy: null
      }
    );
  }
});


// =======================
// 🔹 Export
// =======================

module.exports = mongoose.model('Comment', commentSchema);