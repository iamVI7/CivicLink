import React, { useState, useRef, useEffect } from 'react';
import { useComments } from '../../../context/CommentContext';
import { FiSend, FiLoader } from 'react-icons/fi';
import toast from 'react-hot-toast';

const CommentForm = ({ issueId, parentCommentId = null, onCommentAdded, autoFocus = false }) => {
  const [content, setContent]         = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isFocused, setIsFocused]     = useState(false);
  const { addComment, sendTyping }    = useComments();

  const textareaRef      = useRef(null);
  const typingTimeoutRef = useRef(null);

  const handleTyping = () => {
    sendTyping(true);
    if (typingTimeoutRef.current) clearTimeout(typingTimeoutRef.current);
    typingTimeoutRef.current = setTimeout(() => sendTyping(false), 1000);
  };

  useEffect(() => {
    return () => {
      if (typingTimeoutRef.current) {
        clearTimeout(typingTimeoutRef.current);
        sendTyping(false);
      }
    };
  }, [sendTyping]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!content.trim()) { toast.error('Please enter a comment'); return; }
    setIsSubmitting(true);
    const result = await addComment(content, parentCommentId);
    if (result.success) {
      setContent('');
      sendTyping(false);
      if (onCommentAdded) onCommentAdded();
      toast.success('Comment added');
    }
    setIsSubmitting(false);
  };

  const isDisabled = isSubmitting || !content.trim();

  return (
    <form onSubmit={handleSubmit} className="w-full">
      {/* Textarea */}
      <textarea
        ref={textareaRef}
        value={content}
        rows={3}
        autoFocus={autoFocus}
        placeholder={parentCommentId ? 'Write a reply…' : 'Add a comment… (Use @userId)'}
        onChange={(e) => { setContent(e.target.value); handleTyping(); }}
        onFocus={() => setIsFocused(true)}
        onBlur={() => setIsFocused(false)}
        onKeyDown={(e) => {
          if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); handleSubmit(e); }
        }}
        className={`
          w-full px-3.5 py-2.5 text-[13.5px] leading-relaxed
          text-zinc-900 placeholder:text-zinc-300
          bg-white border rounded-lg resize-none outline-none
          transition-all duration-150 box-border block
          ${isFocused
            ? 'border-zinc-900 shadow-[0_0_0_3px_rgba(17,17,16,0.05)]'
            : 'border-zinc-200 hover:border-zinc-300'
          }
        `}
      />

      {/* Footer */}
      <div className="flex items-center justify-between mt-2.5">
        <span className="text-[11px] text-zinc-300 tracking-wide select-none">
          ⏎ to submit · Shift+⏎ new line
        </span>

        <button
          type="submit"
          disabled={isDisabled}
          className={`
            inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-md
            text-[12.5px] font-medium tracking-wide border-none
            transition-all duration-150
            ${isDisabled
              ? 'bg-zinc-100 text-zinc-300 cursor-not-allowed'
              : 'bg-zinc-900 text-white hover:bg-zinc-700 hover:shadow-sm active:scale-[0.98] cursor-pointer'
            }
          `}
        >
          {isSubmitting ? (
            <>
              <FiLoader size={12} strokeWidth={2.5} className="animate-spin" />
              Posting…
            </>
          ) : (
            <>
              <FiSend size={12} strokeWidth={2.5} />
              {parentCommentId ? 'Reply' : 'Comment'}
            </>
          )}
        </button>
      </div>
    </form>
  );
};

export default CommentForm;