import React, { createContext, useContext, useState, useCallback, useEffect, useRef } from 'react';
import { useAuth } from './AuthContext';
import { useSocket } from './SocketContext';
import { commentsAPI } from '../services/api';
import toast from 'react-hot-toast';

const CommentContext = createContext();

// Recursive helper functions
const findAndUpdate = (comments, commentId, updateFn) => {
  return comments.map(comment => {
    if (comment._id === commentId) {
      return updateFn(comment);
    }
    if (comment.replies?.length) {
      return {
        ...comment,
        replies: findAndUpdate(comment.replies, commentId, updateFn)
      };
    }
    return comment;
  });
};

const findAndDelete = (comments, commentId) => {
  return comments.reduce((acc, comment) => {
    if (comment._id === commentId) return acc;
    
    const newComment = { ...comment };
    if (comment.replies?.length) {
      newComment.replies = findAndDelete(comment.replies, commentId);
    }
    acc.push(newComment);
    return acc;
  }, []);
};

const insertReply = (comments, parentId, reply) => {
  return comments.map(comment => {
    if (comment._id === parentId) {
      return {
        ...comment,
        replies: [...(comment.replies || []), reply]
      };
    }
    if (comment.replies?.length) {
      return {
        ...comment,
        replies: insertReply(comment.replies, parentId, reply)
      };
    }
    return comment;
  });
};

const sortComments = (comments, sortBy) => {
  const sorted = [...comments].sort((a, b) => {
    if (a.isPinned && !b.isPinned) return -1;
    if (!a.isPinned && b.isPinned) return 1;
    
    if (sortBy === 'popular') {
      return (b.likeCount || 0) - (a.likeCount || 0);
    }
    return new Date(b.createdAt) - new Date(a.createdAt);
  });

  return sorted.map(comment => ({
    ...comment,
    replies: comment.replies?.length ? sortComments(comment.replies, sortBy) : []
  }));
};

export const CommentProvider = ({ children, issueId }) => {
  const [comments, setComments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [sortBy, setSortBy] = useState('latest');
  const [typingUsers, setTypingUsers] = useState({});
  const { user } = useAuth();
  const { socket } = useSocket();
  const typingTimeouts = useRef({});

  const fetchComments = useCallback(async () => {
    if (!issueId) return;
    
    setLoading(true);
    try {
      const response = await commentsAPI.getForIssue(issueId, sortBy);
      setComments(response.data);
    } catch (error) {
      // ✅ FIX: 401 means the comments endpoint requires auth — expected for
      //    guest users. Silently set empty comments so the UI shows the
      //    "Sign in to join the discussion" prompt without any error toast.
      if (error?.response?.status !== 401) {
        toast.error('Failed to load comments');
      }
      setComments([]);
    } finally {
      setLoading(false);
    }
  }, [issueId, sortBy]);

  useEffect(() => {
    fetchComments();
  }, [fetchComments]);

  useEffect(() => {
    if (!socket || !issueId) return;

    socket.emit('join-room', `issue-${issueId}`);

    const handleNewComment = (newComment) => {
      setComments(prev => {
        if (newComment.parentCommentId) {
          const updated = insertReply(prev, newComment.parentCommentId, newComment);
          return sortComments(updated, sortBy);
        }
        return sortComments([newComment, ...prev], sortBy);
      });
    };

    const handleCommentLiked = ({ commentId, likeCount, liked }) => {
      setComments(prev => findAndUpdate(prev, commentId, comment => ({
        ...comment,
        likeCount,
        isLikedByUser: liked
      })));
    };

    const handleCommentPinned = ({ commentId, isPinned }) => {
      setComments(prev => {
        const updated = prev.map(comment => ({
          ...comment,
          isPinned: comment._id === commentId ? isPinned : false,
          replies: comment.replies?.map(reply => ({
            ...reply,
            isPinned: false
          }))
        }));
        return sortComments(updated, sortBy);
      });
    };

    const handleCommentDeleted = ({ commentId }) => {
      setComments(prev => findAndDelete(prev, commentId));
    };

    const handleUserTyping = ({ userId, username, isTyping }) => {
      if (userId === user?._id) return;

      if (typingTimeouts.current[userId]) {
        clearTimeout(typingTimeouts.current[userId]);
      }

      if (isTyping) {
        setTypingUsers(prev => ({ ...prev, [userId]: username }));
        typingTimeouts.current[userId] = setTimeout(() => {
          setTypingUsers(prev => {
            const newState = { ...prev };
            delete newState[userId];
            return newState;
          });
          delete typingTimeouts.current[userId];
        }, 3000);
      } else {
        setTypingUsers(prev => {
          const newState = { ...prev };
          delete newState[userId];
          return newState;
        });
      }
    };

    socket.on('new-comment', handleNewComment);
    socket.on('comment-liked', handleCommentLiked);
    socket.on('comment-pin-toggled', handleCommentPinned);
    socket.on('comment-deleted', handleCommentDeleted);
    socket.on('user-typing', handleUserTyping);

    return () => {
      socket.off('new-comment', handleNewComment);
      socket.off('comment-liked', handleCommentLiked);
      socket.off('comment-pin-toggled', handleCommentPinned);
      socket.off('comment-deleted', handleCommentDeleted);
      socket.off('user-typing', handleUserTyping);
      socket.emit('leave-room', `issue-${issueId}`);
      
      Object.values(typingTimeouts.current).forEach(clearTimeout);
      typingTimeouts.current = {};
    };
  }, [socket, issueId, user?._id, sortBy]);

  const addComment = async (content, parentCommentId = null) => {
    try {
      const response = await commentsAPI.add(issueId, { content, parentCommentId });
      return { success: true, comment: response.data };
    } catch (error) {
      toast.error('Failed to add comment');
      return { success: false };
    }
  };

  const toggleLike = async (commentId) => {
    try {
      const response = await commentsAPI.toggleLike(issueId, commentId);
      setComments(prev => findAndUpdate(prev, commentId, comment => ({
        ...comment,
        likeCount: response.data.likeCount,
        isLikedByUser: response.data.liked
      })));
      return { success: true };
    } catch (error) {
      toast.error('Failed to like comment');
      return { success: false };
    }
  };

  const togglePin = async (commentId) => {
    try {
      const response = await commentsAPI.togglePin(issueId, commentId);
      return { success: true, isPinned: response.data.isPinned };
    } catch (error) {
      toast.error(error.response?.data?.error || 'Failed to pin comment');
      return { success: false };
    }
  };

  const deleteComment = async (commentId) => {
    try {
      await commentsAPI.delete(issueId, commentId);
      return { success: true };
    } catch (error) {
      toast.error('Failed to delete comment');
      return { success: false };
    }
  };

  const sendTyping = (isTyping) => {
    if (socket) {
      socket.emit('typing', { issueId, isTyping });
    }
  };

  const value = {
    comments,
    loading,
    sortBy,
    setSortBy,
    typingUsers,
    addComment,
    toggleLike,
    togglePin,
    deleteComment,
    sendTyping,
    refreshComments: fetchComments
  };

  return (
    <CommentContext.Provider value={value}>
      {children}
    </CommentContext.Provider>
  );
};

export const useComments = () => {
  const context = useContext(CommentContext);
  if (!context) throw new Error('useComments must be used within CommentProvider');
  return context;
};