// components/ShareIssueButton.jsx
import React, { useState, useRef, useEffect } from 'react';
import { FiShare2, FiLink, FiX } from 'react-icons/fi';
import {
  shareToWhatsApp,
  shareNative,
  copyToClipboard,
  getIssueShareURL,
} from '../../utils/shareUtils';

const F = "'DM Sans', sans-serif";

/* ─────────────────────────────────────────────
   WHATSAPP ICON  (simple inline SVG — no dep)
───────────────────────────────────────────── */
const WhatsAppIcon = ({ size = 13 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor">
    <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347z"/>
    <path d="M12 0C5.373 0 0 5.373 0 12c0 2.125.558 4.118 1.528 5.845L.057 23.882l6.186-1.452A11.942 11.942 0 0012 24c6.627 0 12-5.373 12-12S18.627 0 12 0zm0 21.818a9.79 9.79 0 01-4.988-1.362l-.356-.211-3.694.868.936-3.58-.233-.369A9.79 9.79 0 012.182 12C2.182 6.57 6.57 2.182 12 2.182S21.818 6.57 21.818 12 17.43 21.818 12 21.818z"/>
  </svg>
);

/* ─────────────────────────────────────────────
   SHARE DROPDOWN
───────────────────────────────────────────── */
const ShareDropdown = ({ issueId, issueTitle, onClose }) => {
  const [linkCopied, setLinkCopied] = useState(false);
  const ref = useRef(null);

  // Close on outside click
  useEffect(() => {
    const handler = (e) => {
      if (ref.current && !ref.current.contains(e.target)) onClose();
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, [onClose]);

  // Close on Escape
  useEffect(() => {
    const handler = (e) => { if (e.key === 'Escape') onClose(); };
    document.addEventListener('keydown', handler);
    return () => document.removeEventListener('keydown', handler);
  }, [onClose]);

  const handleCopyLink = async () => {
    const ok = await copyToClipboard(getIssueShareURL(issueId));
    if (ok) {
      setLinkCopied(true);
      setTimeout(() => { setLinkCopied(false); onClose(); }, 1800);
    }
  };

  const handleWhatsApp = () => {
    shareToWhatsApp(issueTitle, issueId);
    onClose();
  };

  const menuItem = (onClick, icon, label, active = false) => (
    <button
      onClick={onClick}
      style={{
        width: '100%',
        display: 'flex', alignItems: 'center', gap: 9,
        padding: '8px 12px',
        border: 'none', borderRadius: 7,
        background: active ? '#f0fdf4' : 'transparent',
        color: active ? '#16a34a' : '#6b6560',
        fontSize: 12.5, fontWeight: 600,
        cursor: 'pointer', fontFamily: F,
        transition: 'background 0.1s, color 0.1s',
        textAlign: 'left',
      }}
      onMouseEnter={e => { if (!active) { e.currentTarget.style.background = '#f5f2ed'; e.currentTarget.style.color = '#0f0e0d'; } }}
      onMouseLeave={e => { if (!active) { e.currentTarget.style.background = 'transparent'; e.currentTarget.style.color = '#6b6560'; } }}
    >
      {icon}
      {label}
    </button>
  );

  return (
    <div
      ref={ref}
      style={{
        position: 'absolute', top: 'calc(100% + 6px)', right: 0,
        zIndex: 100,
        width: 200,
        background: '#fff',
        border: '1px solid #ebe8e3',
        borderRadius: 10,
        boxShadow: '0 4px 6px rgba(0,0,0,0.04), 0 10px 30px rgba(15,14,13,0.10)',
        padding: '6px',
        fontFamily: F,
      }}
    >
      {/* Header */}
      <div style={{
        display: 'flex', alignItems: 'center', justifyContent: 'space-between',
        padding: '4px 8px 8px',
        borderBottom: '1px solid #f5f2ed',
        marginBottom: 4,
      }}>
        <span style={{ fontSize: 10, fontWeight: 700, letterSpacing: '0.14em', textTransform: 'uppercase', color: '#c4bfb8' }}>
          Share Issue
        </span>
        <button
          onClick={onClose}
          style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#c4bfb8', display: 'flex', padding: 2 }}
          onMouseEnter={e => { e.currentTarget.style.color = '#0f0e0d'; }}
          onMouseLeave={e => { e.currentTarget.style.color = '#c4bfb8'; }}
        >
          <FiX size={12} />
        </button>
      </div>

      {menuItem(
        handleCopyLink,
        <FiLink size={13} color={linkCopied ? '#16a34a' : 'currentColor'} />,
        linkCopied ? 'Link copied!' : 'Copy link',
        linkCopied,
      )}

      {menuItem(
        handleWhatsApp,
        <WhatsAppIcon size={13} />,
        'Share on WhatsApp',
      )}
    </div>
  );
};

/* ─────────────────────────────────────────────
   MAIN EXPORT
───────────────────────────────────────────── */

/**
 * ShareIssueButton
 *
 * Props:
 *   issueId    string  — issue._id
 *   issueTitle string  — issue.title
 *   style      object  — optional style overrides for the button
 */
const ShareIssueButton = ({ issueId, issueTitle, style = {} }) => {
  const [open, setOpen] = useState(false);

  const handleClick = async () => {
    // On mobile: try Web Share API first, fall back to dropdown
    if (navigator.share && window.innerWidth < 768) {
      const result = await shareNative(issueTitle, issueId);
      // Only open dropdown if share API not available or failed
      if (result === 'failed') setOpen(o => !o);
      return;
    }
    setOpen(o => !o);
  };

  return (
    <div style={{ position: 'relative', display: 'inline-block' }}>
      <button
        onClick={handleClick}
        style={{
          display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6,
          padding: '11px', borderRadius: 8,
          border: '1px solid #e5e0d8',
          background: open ? '#f5f2ed' : 'transparent',
          color: '#9ca3af',
          fontSize: 13, fontWeight: 600,
          cursor: 'pointer', fontFamily: F,
          transition: 'all 0.15s',
          width: '100%',
          ...style,
        }}
        onMouseEnter={e => { e.currentTarget.style.background = '#f5f2ed'; e.currentTarget.style.color = '#0f0e0d'; e.currentTarget.style.borderColor = '#c4bfb8'; }}
        onMouseLeave={e => { if (!open) { e.currentTarget.style.background = 'transparent'; e.currentTarget.style.color = '#9ca3af'; e.currentTarget.style.borderColor = '#e5e0d8'; } }}
      >
        <FiShare2 size={14} />
        Share
      </button>

      {open && (
        <ShareDropdown
          issueId={issueId}
          issueTitle={issueTitle}
          onClose={() => setOpen(false)}
        />
      )}
    </div>
  );
};

export default ShareIssueButton;