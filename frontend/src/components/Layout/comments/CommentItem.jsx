import React, { useState, useRef, useEffect } from 'react';
import { useAuth } from '../../../context/AuthContext';
import { useComments } from '../../../context/CommentContext';
import CommentForm from './CommentForm';
import {
  FiArrowUp,
  FiMoreHorizontal,
  FiTrash2,
  FiMapPin,
  FiCornerDownRight,
  FiUser,
  FiShield,
  FiStar,
} from 'react-icons/fi';
import toast from 'react-hot-toast';

/* ─── Helpers ─────────────────────────────────────────────────────────── */
const ROLE_BADGE = {
  admin:     { icon: FiStar,   label: 'Admin',     className: 'bg-violet-50 border-violet-200 text-violet-700' },
  authority: { icon: FiShield, label: 'Authority', className: 'bg-blue-50 border-blue-200 text-blue-700' },
  default:   { icon: FiUser,   label: 'Citizen',   className: 'bg-zinc-100 border-zinc-200 text-zinc-500' },
};

const getRoleBadge = (role) => ROLE_BADGE[role] || ROLE_BADGE.default;

const formatDate = (dateStr) =>
  new Date(dateStr).toLocaleDateString('en-IN', {
    day: 'numeric', month: 'short', year: 'numeric',
    hour: '2-digit', minute: '2-digit',
  });

const AVATAR_PALETTES = [
  'bg-blue-100 text-blue-700',
  'bg-orange-100 text-orange-700',
  'bg-green-100 text-green-700',
  'bg-purple-100 text-purple-700',
  'bg-pink-100 text-pink-700',
  'bg-indigo-100 text-indigo-700',
];

/* ─── Avatar ──────────────────────────────────────────────────────────── */
const Avatar = ({ user, size = 'md' }) => {
  const name    = user?.name || '?';
  const initial = name.charAt(0).toUpperCase();
  const palette = AVATAR_PALETTES[(name.charCodeAt(0) || 0) % AVATAR_PALETTES.length];
  const dim     = size === 'sm' ? 'w-[26px] h-[26px] text-[10px]' : 'w-[34px] h-[34px] text-[13px]';

  if (user?.avatar) {
    return (
      <img
        src={user.avatar}
        alt={name}
        className={`${dim} rounded-full object-cover border border-zinc-200 shrink-0`}
      />
    );
  }
  return (
    <div className={`${dim} ${palette} rounded-full flex items-center justify-center font-semibold shrink-0 select-none border border-white`}>
      {initial}
    </div>
  );
};

/* ─── Role badge ──────────────────────────────────────────────────────── */
const RoleBadge = ({ role }) => {
  const badge   = getRoleBadge(role);
  const Icon    = badge.icon;
  return (
    <span className={`inline-flex items-center gap-1 px-1.5 py-px rounded-full border text-[10px] font-medium ${badge.className}`}>
      <Icon size={9} strokeWidth={2.5} />
      {badge.label}
    </span>
  );
};

/* ─── Pinned badge ────────────────────────────────────────────────────── */
const PinnedBadge = () => (
  <span className="inline-flex items-center gap-1 px-1.5 py-px rounded-full border border-amber-200 bg-amber-50 text-amber-700 text-[10px] font-medium">
    <FiMapPin size={9} strokeWidth={2.5} />
    Pinned
  </span>
);

/* ─── Like button ─────────────────────────────────────────────────────── */
const LikeButton = ({ liked, count, onClick }) => (
  <button
    onClick={onClick}
    className={`
      inline-flex items-center gap-1 px-2.5 py-1 rounded-md border text-xs font-medium transition-colors
      ${liked
        ? 'border-blue-200 bg-blue-50 text-blue-600'
        : 'border-zinc-200 bg-zinc-50 text-zinc-500 hover:border-zinc-300 hover:text-zinc-700 hover:bg-zinc-100'
      }
    `}
  >
    <FiArrowUp size={11} strokeWidth={2.5} />
    {count || 0}
  </button>
);

/* ─── Action button (reply, more) ─────────────────────────────────────── */
const ActionBtn = ({ onClick, active, children }) => (
  <button
    onClick={onClick}
    className={`
      inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md border text-xs transition-colors
      ${active
        ? 'border-zinc-300 bg-zinc-100 text-zinc-800'
        : 'border-zinc-200 bg-zinc-50 text-zinc-500 hover:border-zinc-300 hover:text-zinc-700 hover:bg-zinc-100'
      }
    `}
  >
    {children}
  </button>
);

/* ─── Replies toggle ──────────────────────────────────────────────────── */
const RepliesToggle = ({ count, open, onClick }) => (
  <button
    onClick={onClick}
    className={`
      inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-medium transition-colors
      ${open
        ? 'bg-zinc-900 text-white'
        : 'bg-zinc-100 text-zinc-500 hover:bg-zinc-200 hover:text-zinc-700'
      }
    `}
  >
    <FiCornerDownRight size={11} strokeWidth={2.5} />
    {open ? 'Hide' : `${count} ${count === 1 ? 'reply' : 'replies'}`}
  </button>
);

/* ─── Inline delete confirm ───────────────────────────────────────────── */
const DeleteConfirm = ({ onConfirm, onCancel, isReply = false }) => (
  <div className="mt-3 rounded-xl border border-zinc-200 bg-white overflow-hidden shadow-[0_2px_8px_rgba(0,0,0,0.06)]">
    {/* Header stripe */}
    <div className="px-4 pt-3.5 pb-3 border-b border-zinc-100">
      <div className="flex items-center gap-2 mb-0.5">
        <div className="w-5 h-5 rounded-full bg-red-100 flex items-center justify-center shrink-0">
          <FiTrash2 size={10} className="text-red-600" strokeWidth={2.5} />
        </div>
        <span className="text-[13px] font-semibold text-zinc-900 tracking-tight">
          Delete {isReply ? 'reply' : 'comment'}
        </span>
      </div>
      <p className="text-[12px] text-zinc-400 pl-7 leading-relaxed">
        This can't be undone.
      </p>
    </div>
    {/* Actions */}
    <div className="flex items-center justify-end gap-2 px-4 py-3 bg-zinc-50">
      <button
        onClick={onCancel}
        className="px-3 py-1.5 rounded-lg border border-zinc-200 bg-white text-[12px] font-medium text-zinc-600 hover:border-zinc-300 hover:text-zinc-800 transition-colors"
      >
        Cancel
      </button>
      <button
        onClick={onConfirm}
        className="px-3 py-1.5 rounded-lg bg-red-600 border border-red-600 text-[12px] font-medium text-white hover:bg-red-700 hover:border-red-700 transition-colors"
      >
        Delete
      </button>
    </div>
  </div>
);

/* ─── Content renderer (mention highlighting) ─────────────────────────── */
const CommentContent = ({ content }) => {
  const parts = content.split(/(@[a-f\d]{24})/g);
  return (
    <p className="text-[13.5px] text-zinc-600 leading-relaxed whitespace-pre-wrap break-words mb-2.5">
      {parts.map((part, i) =>
        part.startsWith('@') && part.length === 25
          ? <span key={i} className="text-blue-600 font-medium bg-blue-50 px-1 py-px rounded text-[0.95em]">@user</span>
          : part
      )}
    </p>
  );
};

/* ─── Dropdown menu ───────────────────────────────────────────────────── */
const DropdownMenu = ({ canPin, isPinned, canDelete, onPin, onDelete, onClose }) => {
  const ref = useRef(null);

  useEffect(() => {
    const handler = (e) => { if (ref.current && !ref.current.contains(e.target)) onClose(); };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, [onClose]);

  return (
    <div
      ref={ref}
      className="absolute right-0 top-[calc(100%+6px)] z-50 min-w-[150px] bg-white border border-zinc-200 rounded-lg shadow-[0_4px_16px_rgba(0,0,0,0.07),0_1px_4px_rgba(0,0,0,0.04)] overflow-hidden"
    >
      {(canPin || isPinned) && (
        <button
          onClick={onPin}
          className={`w-full flex items-center gap-2 px-3.5 py-2.5 text-[12.5px] text-zinc-800 hover:bg-zinc-50 transition-colors text-left ${canDelete ? 'border-b border-zinc-100' : ''}`}
        >
          <FiMapPin size={12} strokeWidth={2} />
          {isPinned ? 'Unpin comment' : 'Pin comment'}
        </button>
      )}
      {canDelete && (
        <button
          onClick={onDelete}
          className="w-full flex items-center gap-2 px-3.5 py-2.5 text-[12.5px] text-red-600 hover:bg-red-50 transition-colors text-left"
        >
          <FiTrash2 size={12} strokeWidth={2} />
          Delete
        </button>
      )}
    </div>
  );
};

/* ─── Reply item ──────────────────────────────────────────────────────── */
const ReplyItem = ({ comment, issueId }) => {
  const { user }                              = useAuth();
  const { toggleLike, deleteComment }         = useComments();
  const [showMenu, setShowMenu]               = useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);

  const isAuthor    = user?._id === comment.userId?._id;
  const isAuthority = user?.role === 'authority' || user?.role === 'admin';
  const canDelete   = isAuthor || isAuthority;

  const handleLike = async () => {
    if (!user) { toast.error('Please login to like comments'); return; }
    await toggleLike(comment._id);
  };

  const handleDelete = async () => {
    const result = await deleteComment(comment._id);
    if (result.success) toast.success('Reply deleted');
    setShowDeleteConfirm(false);
  };

  return (
    <div className="flex gap-2.5 p-3 bg-zinc-50 rounded-lg border border-zinc-100">
      <Avatar user={comment.userId} size="sm" />

      <div className="flex-1 min-w-0">
        {/* Meta */}
        <div className="flex items-center gap-1.5 flex-wrap mb-1.5">
          <span className="text-[12.5px] font-semibold text-zinc-900 tracking-tight">
            {comment.userId?.name || 'Anonymous'}
          </span>
          <RoleBadge role={comment.userId?.role} />
          <span className="text-[10.5px] text-zinc-400 ml-auto whitespace-nowrap">
            {formatDate(comment.createdAt)}
          </span>
        </div>

        {/* Content */}
        <CommentContent content={comment.content} />

        {/* Actions */}
        <div className="flex items-center gap-1.5">
          <LikeButton
            liked={comment.isLikedByUser}
            count={comment.likeCount}
            onClick={handleLike}
          />
          {canDelete && !showDeleteConfirm && (
            <div className="relative ml-auto">
              <ActionBtn onClick={() => setShowMenu(v => !v)} active={showMenu}>
                <FiMoreHorizontal size={12} strokeWidth={2} />
              </ActionBtn>
              {showMenu && (
                <DropdownMenu
                  canPin={false}
                  isPinned={false}
                  canDelete={canDelete}
                  onPin={() => {}}
                  onDelete={() => { setShowDeleteConfirm(true); setShowMenu(false); }}
                  onClose={() => setShowMenu(false)}
                />
              )}
            </div>
          )}
        </div>

        {showDeleteConfirm && (
          <DeleteConfirm
            isReply
            onConfirm={handleDelete}
            onCancel={() => setShowDeleteConfirm(false)}
          />
        )}
      </div>
    </div>
  );
};

/* ─── Comment item ────────────────────────────────────────────────────── */
const CommentItem = ({ comment, issueId, depth = 0 }) => {
  const { user }                                  = useAuth();
  const { toggleLike, togglePin, deleteComment }  = useComments();
  const [showReplyForm, setShowReplyForm]         = useState(false);
  const [showReplies, setShowReplies]             = useState(false);
  const [showMenu, setShowMenu]                   = useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);

  const isAuthor    = user?._id === comment.userId?._id;
  const isAuthority = user?.role === 'authority' || user?.role === 'admin';
  const canPin      = isAuthority;
  const canDelete   = isAuthor || isAuthority;
  const hasMenu     = canPin || canDelete;
  const replyCount  = comment.replies?.length || 0;

  const handleLike = async () => {
    if (!user) { toast.error('Please login to like comments'); return; }
    await toggleLike(comment._id);
  };

  const handlePin = async () => {
    const result = await togglePin(comment._id);
    if (result.success) toast.success(result.isPinned ? 'Comment pinned' : 'Comment unpinned');
    setShowMenu(false);
  };

  const handleDelete = async () => {
    const result = await deleteComment(comment._id);
    if (result.success) toast.success('Comment deleted');
    setShowDeleteConfirm(false);
  };

  return (
    <div className={comment.isPinned ? 'bg-amber-50/60 rounded-xl' : ''}>
      {/* ── Comment body ── */}
      <div className="flex gap-3 p-3.5">
        <Avatar user={comment.userId} size="md" />

        <div className="flex-1 min-w-0">
          {/* Meta */}
          <div className="flex items-center gap-1.5 flex-wrap mb-1.5">
            <span className="text-[13px] font-semibold text-zinc-900 tracking-tight">
              {comment.userId?.name || 'Anonymous'}
            </span>
            <RoleBadge role={comment.userId?.role} />
            {comment.isPinned && <PinnedBadge />}
            <span className="text-[11px] text-zinc-400 ml-auto whitespace-nowrap">
              {formatDate(comment.createdAt)}
            </span>
          </div>

          {/* Content */}
          <CommentContent content={comment.content} />

          {/* Action row */}
          <div className="flex items-center gap-1.5 flex-wrap">
            <LikeButton
              liked={comment.isLikedByUser}
              count={comment.likeCount}
              onClick={handleLike}
            />

            {user && (
              <ActionBtn
                onClick={() => { setShowReplyForm(v => !v); if (!showReplies && replyCount > 0) setShowReplies(true); }}
                active={showReplyForm}
              >
                <FiCornerDownRight size={11} strokeWidth={2.5} />
                Reply
              </ActionBtn>
            )}

            {replyCount > 0 && (
              <RepliesToggle
                count={replyCount}
                open={showReplies}
                onClick={() => setShowReplies(v => !v)}
              />
            )}

            {hasMenu && !showDeleteConfirm && (
              <div className="relative ml-auto">
                <ActionBtn onClick={() => setShowMenu(v => !v)} active={showMenu}>
                  <FiMoreHorizontal size={13} strokeWidth={2} />
                </ActionBtn>
                {showMenu && (
                  <DropdownMenu
                    canPin={canPin}
                    isPinned={comment.isPinned}
                    canDelete={canDelete}
                    onPin={handlePin}
                    onDelete={() => { setShowDeleteConfirm(true); setShowMenu(false); }}
                    onClose={() => setShowMenu(false)}
                  />
                )}
              </div>
            )}
          </div>

          {/* Delete confirm */}
          {showDeleteConfirm && (
            <DeleteConfirm
              onConfirm={handleDelete}
              onCancel={() => setShowDeleteConfirm(false)}
            />
          )}

          {/* Reply form */}
          {showReplyForm && (
            <div className="mt-3.5 p-3 bg-zinc-50 rounded-lg border border-zinc-100">
              <CommentForm
                issueId={issueId}
                parentCommentId={comment._id}
                onCommentAdded={() => { setShowReplyForm(false); setShowReplies(true); }}
                autoFocus
              />
            </div>
          )}
        </div>
      </div>

      {/* ── Replies panel ── */}
      {showReplies && replyCount > 0 && (
        <div className="px-3.5 pb-3.5 flex flex-col gap-2 pl-[calc(0.875rem+34px+0.75rem)]">
          {comment.replies.map(reply => (
            <ReplyItem key={reply._id} comment={reply} issueId={issueId} />
          ))}
        </div>
      )}
    </div>
  );
};

export default CommentItem;