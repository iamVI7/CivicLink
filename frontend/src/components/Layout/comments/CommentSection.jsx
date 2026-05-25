import React, { useState, useRef, useEffect } from 'react';
import { useAuth } from '../../../context/AuthContext';
import { CommentProvider, useComments } from '../../../context/CommentContext';
import CommentItem from './CommentItem';
import CommentForm from './CommentForm';
import TypingIndicator from './TypingIndicator';
import { FiMessageSquare, FiChevronDown } from 'react-icons/fi';

/* ─── Avatar ─────────────────────────────────────────────────────────── */
const AVATAR_PALETTES = [
  'bg-blue-100 text-blue-700',
  'bg-orange-100 text-orange-700',
  'bg-green-100 text-green-700',
  'bg-purple-100 text-purple-700',
  'bg-pink-100 text-pink-700',
  'bg-indigo-100 text-indigo-700',
];

const Avatar = ({ name = '?', size = 'md' }) => {
  const palette = AVATAR_PALETTES[(name.charCodeAt(0) || 0) % AVATAR_PALETTES.length];
  const sizeClass = size === 'sm' ? 'w-6 h-6 text-[10px]' : 'w-[30px] h-[30px] text-xs';
  return (
    <div className={`${sizeClass} ${palette} rounded-full flex items-center justify-center font-medium shrink-0 select-none`}>
      {name.charAt(0).toUpperCase()}
    </div>
  );
};

/* ─── Sort dropdown ──────────────────────────────────────────────────── */
const SortMenu = ({ sortBy, setSortBy }) => {
  const [open, setOpen] = useState(false);
  const ref = useRef(null);
  const options = [
    { value: 'latest', label: 'Latest' },
    { value: 'popular', label: 'Most Liked' },
  ];

  useEffect(() => {
    const handler = (e) => {
      if (ref.current && !ref.current.contains(e.target)) setOpen(false);
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  const current = options.find(o => o.value === sortBy)?.label;

  return (
    <div ref={ref} className="relative">
      <button
        onClick={() => setOpen(v => !v)}
        className="flex items-center gap-1.5 px-2.5 py-1 text-xs text-zinc-500 border border-zinc-200 rounded-md hover:border-zinc-300 hover:text-zinc-700 transition-colors"
      >
        {current}
        <FiChevronDown
          size={11}
          strokeWidth={2.5}
          className={`transition-transform duration-200 ${open ? 'rotate-180' : ''}`}
        />
      </button>

      {open && (
        <div className="absolute right-0 top-[calc(100%+6px)] z-50 min-w-[130px] bg-white border border-zinc-200 rounded-lg shadow-[0_4px_16px_rgba(0,0,0,0.07),0_1px_4px_rgba(0,0,0,0.04)] overflow-hidden">
          {options.map((opt, i) => (
            <button
              key={opt.value}
              onClick={() => { setSortBy(opt.value); setOpen(false); }}
              className={[
                'w-full text-left px-3.5 py-2 text-[12.5px] text-zinc-800 hover:bg-zinc-50 transition-colors',
                i < options.length - 1 ? 'border-b border-zinc-100' : '',
                sortBy === opt.value ? 'font-medium' : '',
              ].join(' ')}
            >
              {opt.label}
            </button>
          ))}
        </div>
      )}
    </div>
  );
};

/* ─── Compose card ───────────────────────────────────────────────────── */
const ComposeCard = ({ issueId, onCommentAdded, isAuthenticated }) => {
  if (!isAuthenticated) {
    return (
      <div className="bg-zinc-50 border border-zinc-200 rounded-xl px-4 py-3.5 text-center text-[13px] text-zinc-500">
        <a href="/login" className="text-blue-600 font-medium hover:opacity-75 transition-opacity">
          Sign in
        </a>{' '}
        to join the discussion
      </div>
    );
  }

  return (
    <div className="bg-zinc-50 border border-zinc-200 rounded-xl p-3.5">
      <CommentForm issueId={issueId} onCommentAdded={onCommentAdded} />
    </div>
  );
};

/* ─── Comment card ───────────────────────────────────────────────────── */
/*
  CommentItem is your existing component — we wrap it in a lifted card shell
  here so the visual treatment lives at the section level. If you prefer,
  move the card classes directly into CommentItem and remove this wrapper.

  Nested replies rendered by CommentItem at depth > 0 should be given a
  bg-zinc-50 + rounded-lg inset style inside CommentItem itself so they
  sit visually inside the parent card (see design reference: Option 2).
*/
const CommentCard = ({ comment, issueId }) => (
  <div className="bg-white border border-zinc-200 rounded-xl p-3.5 transition-shadow hover:shadow-[0_2px_8px_rgba(0,0,0,0.05)]">
    <CommentItem
      comment={comment}
      issueId={issueId}
      depth={0}
    />
  </div>
);

/* ─── Section content ────────────────────────────────────────────────── */
const CommentSectionContent = ({ issueId }) => {
  const {
    comments,
    loading,
    sortBy,
    setSortBy,
    typingUsers,
    refreshComments,
  } = useComments();

  const { isAuthenticated } = useAuth();

  const totalComments = comments.reduce((acc, comment) => {
    let count = 1;
    if (comment.replies?.length) {
      count += comment.replies.reduce(
        (ra, reply) => ra + 1 + (reply.replies?.length || 0),
        0
      );
    }
    return acc + count;
  }, 0);

  return (
    <div className="mt-7 w-full">

      {/* ── Header ── */}
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-1.5">
          <FiMessageSquare size={13} className="text-zinc-300" strokeWidth={2} />
          <span className="text-[13px] font-medium text-zinc-900 tracking-tight">
            Comments
          </span>
          <span className="text-[11px] font-medium text-zinc-400 bg-zinc-100 border border-zinc-200 rounded-full px-1.5 py-px leading-none">
            {totalComments}
          </span>
        </div>

        <SortMenu sortBy={sortBy} setSortBy={setSortBy} />
      </div>

      {/* ── Compose ── */}
      <div className="mb-2.5">
        <ComposeCard
          issueId={issueId}
          onCommentAdded={refreshComments}
          isAuthenticated={isAuthenticated}
        />
      </div>

      {/* ── Comment list ── */}
      <div className="flex flex-col gap-2">
        {loading ? (
          <div className="py-12 flex justify-center">
            <div className="w-5 h-5 border border-zinc-200 border-t-zinc-400 rounded-full animate-spin" />
          </div>
        ) : comments.length === 0 ? (
          <div className="py-12 text-center text-[13px] text-zinc-400">
            No comments yet — be the first to share your thoughts.
          </div>
        ) : (
          comments.map(comment => (
            <CommentCard
              key={comment._id}
              comment={comment}
              issueId={issueId}
            />
          ))
        )}
      </div>

      {/* ── Typing indicator ── */}
      {Object.keys(typingUsers).length > 0 && (
        <div className="mt-2 px-4 py-2.5 bg-zinc-50 border border-zinc-200 rounded-xl">
          <TypingIndicator users={Object.values(typingUsers)} />
        </div>
      )}
    </div>
  );
};

/* ─── Root export ────────────────────────────────────────────────────── */
const CommentSection = ({ issueId }) => (
  <CommentProvider issueId={issueId}>
    <CommentSectionContent issueId={issueId} />
  </CommentProvider>
);

export default CommentSection;