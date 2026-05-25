import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { FiAlertTriangle, FiArrowRight, FiX, FiArrowUp } from 'react-icons/fi';
import { useAuth } from '../../context/AuthContext';
import { issuesAPI } from '../../services/api';
import toast from 'react-hot-toast';

const DuplicateIssueAlert = ({ duplicates, onDismiss }) => {
  const navigate = useNavigate();
  const { isAuthenticated } = useAuth();

  // Track upvote state per duplicate issue by _id
  const [upvotedIds, setUpvotedIds] = useState({});
  const [upvotingId, setUpvotingId] = useState(null);
  const [counts, setCounts] = useState(
    () => Object.fromEntries((duplicates || []).map(d => [d._id, d.upvoteCount || 0]))
  );

  if (!duplicates || duplicates.length === 0) return null;

  const nearest = duplicates[0];

  const formatDistance = (meters) => {
    if (meters < 1000) return `${Math.round(meters)}m`;
    return `${(meters / 1000).toFixed(1)}km`;
  };

  const distance = nearest.distance ? formatDistance(nearest.distance) : 'nearby';

  const handleUpvote = async (e, issueId) => {
    e.stopPropagation();
    if (!isAuthenticated) {
      toast.error('Please login to upvote');
      navigate('/login');
      return;
    }
    setUpvotingId(issueId);
    try {
      const response = await issuesAPI.upvote(issueId);
      setUpvotedIds(prev => ({ ...prev, [issueId]: response.data.hasUpvoted }));
      setCounts(prev => ({ ...prev, [issueId]: response.data.upvoteCount }));
      toast.success(response.data.hasUpvoted ? 'Upvoted! Authorities will prioritize this.' : 'Upvote removed');
    } catch {
      toast.error('Failed to upvote');
    } finally {
      setUpvotingId(null);
    }
  };

  return (
    <div className="rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3.5 flex items-start gap-3">
      {/* Icon */}
      <div className="flex-shrink-0 w-8 h-8 rounded-xl bg-amber-100 flex items-center justify-center mt-0.5">
        <FiAlertTriangle size={15} className="text-amber-600" />
      </div>

      {/* Content */}
      <div className="flex-1 min-w-0">
        <p className="text-sm font-semibold text-amber-800 leading-snug">
          Similar issue reported {distance} away
        </p>
        <p className="text-xs text-amber-600 mt-0.5 truncate">
          "{nearest.title}"
        </p>

        {/* Actions row */}
        <div className="mt-2.5 flex items-center gap-3">
          {/* View existing report — unchanged behaviour */}
          <button
            type="button"
            onClick={() => navigate(`/issue/${nearest._id}`)}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-amber-700 hover:text-amber-900 transition-colors group"
          >
            View existing report
            <FiArrowRight size={11} className="group-hover:translate-x-0.5 transition-transform" />
          </button>

          {/* Divider */}
          <span className="text-amber-300 text-xs">·</span>

          {/* Upvote button — support this issue instead of creating a duplicate */}
          <button
            type="button"
            onClick={(e) => handleUpvote(e, nearest._id)}
            disabled={upvotingId === nearest._id}
            className={`inline-flex items-center gap-1.5 text-xs font-semibold transition-colors disabled:opacity-50 disabled:cursor-not-allowed ${
              upvotedIds[nearest._id]
                ? 'text-blue-600'
                : 'text-amber-700 hover:text-amber-900'
            }`}
          >
            <FiArrowUp size={11} />
            {upvotingId === nearest._id
              ? '...'
              : upvotedIds[nearest._id]
                ? `Supported · ${counts[nearest._id]}`
                : `Support · ${counts[nearest._id]}`
            }
          </button>
        </div>
      </div>

      {/* Dismiss — unchanged */}
      <button
        type="button"
        onClick={onDismiss}
        className="flex-shrink-0 text-amber-400 hover:text-amber-600 transition-colors mt-0.5"
      >
        <FiX size={14} />
      </button>
    </div>
  );
};

export default DuplicateIssueAlert;