const Comment = require('../models/Comment');
const User = require('../models/User');
const Issue = require('../models/Issue');
const socketManager = require('../utils/socketManager');
const { citizen } = require('../utils/notificationHelper');

// Get comments for an issue
exports.getIssueComments = async (req, res) => {
  try {
    const { issueId } = req.params;
    const { sort = 'latest' } = req.query;
    const userId = req.user?._id;

    // Build sort query
    let sortQuery = {};
    if (sort === 'popular') {
      sortQuery = { isPinned: -1, likes: -1, createdAt: -1 };
    } else {
      sortQuery = { isPinned: -1, createdAt: -1 };
    }

    // Get all non-deleted comments for the issue
    const allComments = await Comment.find({ 
      issueId, 
      isDeleted: false 
    })
    .populate('userId', 'name email role avatar')
    .populate('mentions', 'name email role avatar')
    .sort(sortQuery)
    .lean();

    // Build comment tree
    const commentMap = {};
    const rootComments = [];

    // First pass: create map and initialize
    allComments.forEach(comment => {
      comment.replies = [];
      // Ensure likes array exists
      comment.likes = comment.likes || [];
      // Add like status
      comment.isLikedByUser = userId ? comment.likes.some(id => id.toString() === userId.toString()) : false;
      // Add virtual likeCount
      comment.likeCount = comment.likes.length;
      commentMap[comment._id] = comment;
    });

    // Second pass: build tree structure
    allComments.forEach(comment => {
      if (comment.parentCommentId) {
        const parent = commentMap[comment.parentCommentId];
        if (parent) {
          parent.replies.push(comment);
        }
      } else {
        rootComments.push(comment);
      }
    });

    // Sort replies by date
    const sortReplies = (comments) => {
      comments.sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt));
      comments.forEach(c => {
        if (c.replies.length) sortReplies(c.replies);
      });
    };
    sortReplies(rootComments);

    res.json(rootComments);
  } catch (error) {
    console.error('Error fetching comments:', error);
    res.status(500).json({ error: 'Failed to fetch comments' });
  }
};

// Add a new comment
exports.addComment = async (req, res) => {
  try {
    const { issueId } = req.params;
    const { content, parentCommentId } = req.body;
    const userId = req.user._id;

    const issue = await Issue.findById(issueId);
    if (!issue) {
      return res.status(404).json({ error: 'Issue not found' });
    }

    // Extract mentions using @name format (supports spaces in names)
    const mentionRegex = /@([^@\s]+(?: [^@\s]+)*)/g;
    const mentions = [];
    const mentionedNames = new Set();
    let match;
    
    while ((match = mentionRegex.exec(content)) !== null) {
      mentionedNames.add(match[1].trim());
    }

    // Find mentioned users by name (partial match not needed here, we need exact names from the text)
    if (mentionedNames.size > 0) {
      const mentionedUsers = await User.find({
        name: { $in: Array.from(mentionedNames) },
        isDeleted: { $ne: true }
      }).select('_id name email role avatar');
      
      mentions.push(...mentionedUsers.map(u => u._id));
    }

    const comment = new Comment({
      content,
      issueId,
      userId,
      parentCommentId: parentCommentId || null,
      mentions,
      likes: []
    });

    await comment.save();

    const populatedComment = await Comment.findById(comment._id)
      .populate('userId', 'name email role avatar')
      .populate('mentions', 'name email role avatar')
      .lean();

    populatedComment.likes = populatedComment.likes || [];
    populatedComment.isLikedByUser = false;
    populatedComment.likeCount = 0;
    populatedComment.replies = [];

    // Send notifications
    const io = socketManager.getIO();

    // Notify issue owner (if new top-level comment and not self)
    if (!parentCommentId && issue.createdBy.toString() !== userId.toString()) {
      await citizen.newComment(issue.createdBy, issue, req.user.name);
    }

    // Notify parent comment owner (if this is a reply)
    if (parentCommentId) {
      const parentComment = await Comment.findById(parentCommentId).populate('userId');
      if (parentComment && parentComment.userId._id.toString() !== userId.toString()) {
        await citizen.newComment(
          parentComment.userId._id,
          issue,
          `${req.user.name} replied to your comment`
        );
      }
    }

    // Notify mentioned users
    for (const mentionedUserId of mentions) {
      if (mentionedUserId.toString() !== userId.toString()) {
        const mentionedUser = await User.findById(mentionedUserId);
        if (mentionedUser) {
          await citizen.newComment(
            mentionedUserId,
            issue,
            `${req.user.name} mentioned you in a comment`
          );
        }
      }
    }

    io.to(`issue-${issueId}`).emit('new-comment', populatedComment);

    res.status(201).json(populatedComment);
  } catch (error) {
    console.error('Error adding comment:', error);
    res.status(500).json({ error: 'Failed to add comment' });
  }
};

// Toggle like
exports.toggleLike = async (req, res) => {
  try {
    const { commentId } = req.params;
    const userId = req.user._id;

    const comment = await Comment.findById(commentId);
    if (!comment) {
      return res.status(404).json({ error: 'Comment not found' });
    }

    // Ensure likes array exists
    comment.likes = comment.likes || [];

    const hasLiked = comment.likes.some(id => id.toString() === userId.toString());
    
    let updatedComment;
    if (hasLiked) {
      updatedComment = await Comment.findByIdAndUpdate(
        commentId,
        { $pull: { likes: userId } },
        { new: true }
      ).select('likes');
    } else {
      updatedComment = await Comment.findByIdAndUpdate(
        commentId,
        { $addToSet: { likes: userId } },
        { new: true }
      ).select('likes');
    }

    // Ensure likes array exists in response
    updatedComment.likes = updatedComment.likes || [];

    const io = socketManager.getIO();
    io.to(`issue-${comment.issueId}`).emit('comment-liked', {
      commentId,
      userId,
      likeCount: updatedComment.likes.length,
      liked: !hasLiked
    });

    // Notify comment owner
    if (!hasLiked && comment.userId.toString() !== userId.toString()) {
      const issue = await Issue.findById(comment.issueId);
      await citizen.newComment(
        comment.userId,
        issue,
        `${req.user.name} liked your comment`
      );
    }

    res.json({
      liked: !hasLiked,
      likeCount: updatedComment.likes.length
    });
  } catch (error) {
    console.error('Error toggling like:', error);
    res.status(500).json({ error: 'Failed to toggle like' });
  }
};

// Toggle pin
exports.togglePin = async (req, res) => {
  try {
    const { commentId } = req.params;
    const userId = req.user._id;

    if (req.user.role !== 'authority' && req.user.role !== 'admin') {
      return res.status(403).json({ error: 'Only authorities can pin comments' });
    }

    const comment = await Comment.findById(commentId);
    if (!comment) {
      return res.status(404).json({ error: 'Comment not found' });
    }

    const newPinStatus = !comment.isPinned;
    
    if (newPinStatus) {
      await Comment.updateMany(
        { issueId: comment.issueId, isPinned: true },
        { isPinned: false, pinnedBy: null }
      );
    }

    comment.isPinned = newPinStatus;
    comment.pinnedBy = newPinStatus ? userId : null;
    await comment.save();

    const io = socketManager.getIO();
    io.to(`issue-${comment.issueId}`).emit('comment-pin-toggled', {
      commentId,
      isPinned: newPinStatus,
      pinnedBy: newPinStatus ? userId : null
    });

    res.json({ isPinned: newPinStatus });
  } catch (error) {
    console.error('Error toggling pin:', error);
    res.status(500).json({ error: 'Failed to toggle pin' });
  }
};

// Delete comment (recursive soft delete)
exports.deleteComment = async (req, res) => {
  try {
    const { commentId } = req.params;
    const userId = req.user._id;
    const userRole = req.user.role;

    const comment = await Comment.findById(commentId);
    if (!comment) {
      return res.status(404).json({ error: 'Comment not found' });
    }

    // Check authorization
    if (comment.userId.toString() !== userId.toString() && 
        userRole !== 'authority' && 
        userRole !== 'admin') {
      return res.status(403).json({ error: 'Not authorized' });
    }

    // Recursively delete all replies
    const deleteReplies = async (parentId) => {
      const replies = await Comment.find({ parentCommentId: parentId, isDeleted: false });
      for (const reply of replies) {
        await deleteReplies(reply._id);
        reply.isDeleted = true;
        reply.deletedAt = new Date();
        await reply.save();
      }
    };

    await deleteReplies(commentId);

    comment.isDeleted = true;
    comment.deletedAt = new Date();
    await comment.save();

    const io = socketManager.getIO();
    io.to(`issue-${comment.issueId}`).emit('comment-deleted', {
      commentId,
      parentCommentId: comment.parentCommentId
    });

    res.json({ message: 'Comment deleted successfully' });
  } catch (error) {
    console.error('Error deleting comment:', error);
    res.status(500).json({ error: 'Failed to delete comment' });
  }
};