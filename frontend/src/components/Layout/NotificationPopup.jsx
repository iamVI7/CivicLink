// frontend/src/components/Layout/NotificationPopup.jsx
import { useEffect, useRef, useState, createContext, useContext, useCallback } from "react";
import { useSocket } from "../../context/SocketContext";
import { useAuth } from "../../context/AuthContext";

/* ══════════════════════════════════════════════
   NOTIFICATION TYPES - WILL BE EXPORTED AT BOTTOM
══════════════════════════════════════════════ */
const NOTIFICATION_TYPES = {
  SUCCESS: "success",
  ERROR: "error",
  WARNING: "warning",
  INFO: "info",
  EVENT: "event",
  SYSTEM: "system",
};

/* ══════════════════════════════════════════════
   NOTIFICATION CONTEXT
══════════════════════════════════════════════ */
const NotificationContext = createContext(null);
let _globalAdd = null;

function NotificationProvider({ children }) {
  const [notifications, setNotifications] = useState([]);
  const counter = useRef(0);

  const removeNotification = useCallback((id) => {
    setNotifications((prev) => prev.filter((n) => n.id !== id));
  }, []);

  const addNotification = useCallback(({ type = "info", title, message, duration = 4500, persistent = false }) => {
    const id = ++counter.current;
    setNotifications((prev) => [...prev.slice(-4), { id, type, title, message, duration, persistent, createdAt: Date.now() }]);
    if (!persistent) setTimeout(() => removeNotification(id), duration);
    return id;
  }, [removeNotification]);

  useEffect(() => {
    _globalAdd = addNotification;
  }, [addNotification]);

  const notify = {
    success: (title, message, opts) => addNotification({ type: "success", title, message, ...opts }),
    error:   (title, message, opts) => addNotification({ type: "error",   title, message, persistent: true, ...opts }),
    warning: (title, message, opts) => addNotification({ type: "warning", title, message, ...opts }),
    info:    (title, message, opts) => addNotification({ type: "info",    title, message, ...opts }),
    event:   (title, message, opts) => addNotification({ type: "event",   title, message, duration: 6000, ...opts }),
    system:  (title, message, opts) => addNotification({ type: "system",  title, message, ...opts }),
  };

  return (
    <NotificationContext.Provider value={{ notifications, notify, removeNotification, addNotification }}>
      {children}
      {/* Bridge that converts socket events → toasts */}
      <SocketToastBridge notify={notify} />
    </NotificationContext.Provider>
  );
}

function useNotification() {
  const ctx = useContext(NotificationContext);
  if (!ctx) throw new Error("useNotification must be used inside NotificationProvider");
  return ctx;
}

function notifyGlobal(notification) {
  if (_globalAdd) _globalAdd(notification);
}

/* ══════════════════════════════════════════════
   SOCKET → TOAST BRIDGE
══════════════════════════════════════════════ */
function SocketToastBridge({ notify }) {
  const socketContext = useSocket();
  const socket = socketContext?.socket ?? null;
  const authContext = useAuth();
  const logout = authContext?.logout ?? null;

  useEffect(() => {
    if (!socket) return;

    // ── Issue status changed (sent only to the reporter) ──
    const onStatusUpdate = ({ title, status, comment }) => {
      const statusLabels = {
        'in-progress': 'In Progress',
        resolved: 'Resolved',
        closed: 'Closed',
        reported: 'Reported',
      };
      const label = statusLabels[status] || status;
      const typeMap = {
        resolved: 'success',
        'in-progress': 'info',
        closed: 'system',
        reported: 'warning',
      };
      notify[typeMap[status] || 'info'](
        `Issue ${label}`,
        `"${title}" has been marked as ${label}.${comment ? ` Note: ${comment}` : ''}`,
        { duration: 6000 }
      );
    };

    // ── New issue reported (sent to admins + authorities) ──
    const onNewIssue = ({ title, category }) => {
      notify.event(
        'New Issue Reported',
        `A new ${category} issue has been submitted: "${title}"`,
        { duration: 5000 }
      );
    };

    // ── Upvote milestone (sent to reporter only) ──
    const onUpvoteMilestone = ({ title, count }) => {
      notify.event(
        `🎉 ${count} Upvotes!`,
        `Your issue "${title}" has reached ${count} upvotes and is gaining attention.`,
        { duration: 6000 }
      );
    };

    // ── Account status changes ──
    const onAccountApproved = ({ message }) => {
      notify.success('Account Approved', message, { duration: 7000 });
    };
    const onAccountRejected = ({ message }) => {
      notify.error('Account Update', message);
    };
    const onAccountSuspended = ({ message }) => {
      notify.error('Account Suspended', message, { persistent: true });
    };

    // ── Account deleted: show warning then force logout after 3s ──
    const onAccountDeleted = ({ message }) => {
      notify.error(
        'Account Deleted',
        message || 'Your account has been deleted by an administrator.',
        { duration: 4000 }
      );
      setTimeout(() => { if (logout) logout(); }, 3000);
    };

    // ── Issue removed by admin (sent to reporter only) ──
    const onIssueDeleted = ({ message, title }) => {
      notify.warning('Issue Removed', message || `Your issue "${title}" has been removed.`, { duration: 6000 });
    };

    // ── Issue updated (for admins/authorities dashboard refresh) ──
    const onIssueUpdated = ({ type, message }) => {
      if (type === 'deleted') {
        notify.system('Issue Update', message || 'An issue has been deleted', { duration: 4000 });
      }
    };

    socket.on('issue_status_updated', onStatusUpdate);
    socket.on('new_issue_reported',   onNewIssue);
    socket.on('upvote_milestone',     onUpvoteMilestone);
    socket.on('account_approved',     onAccountApproved);
    socket.on('account_rejected',     onAccountRejected);
    socket.on('account_suspended',    onAccountSuspended);
    socket.on('account_deleted',      onAccountDeleted);
    socket.on('issue_deleted',        onIssueDeleted);
    socket.on('issue_updated',        onIssueUpdated);

    return () => {
      socket.off('issue_status_updated', onStatusUpdate);
      socket.off('new_issue_reported',   onNewIssue);
      socket.off('upvote_milestone',     onUpvoteMilestone);
      socket.off('account_approved',     onAccountApproved);
      socket.off('account_rejected',     onAccountRejected);
      socket.off('account_suspended',    onAccountSuspended);
      socket.off('account_deleted',      onAccountDeleted);
      socket.off('issue_deleted',        onIssueDeleted);
      socket.off('issue_updated',        onIssueUpdated);
    };
  }, [socket, notify, logout]);

  return null;
}

/* ══════════════════════════════════════════════
   DESIGN TOKENS
══════════════════════════════════════════════ */
const T = {
  success: {
    accent: '#16a34a', softBg: '#f0fdf4', iconBg: '#dcfce7', iconColor: '#16a34a',
    titleColor: '#14532d', msgColor: '#166534', border: '#bbf7d0', glow: 'rgba(22,163,74,0.12)',
  },
  error: {
    accent: '#dc2626', softBg: '#fff5f5', iconBg: '#fee2e2', iconColor: '#dc2626',
    titleColor: '#7f1d1d', msgColor: '#991b1b', border: '#fecaca', glow: 'rgba(220,38,38,0.12)',
  },
  warning: {
    accent: '#d97706', softBg: '#fffbeb', iconBg: '#fef3c7', iconColor: '#d97706',
    titleColor: '#78350f', msgColor: '#92400e', border: '#fde68a', glow: 'rgba(217,119,6,0.12)',
  },
  info: {
    accent: '#2563eb', softBg: '#eff6ff', iconBg: '#dbeafe', iconColor: '#2563eb',
    titleColor: '#1e3a8a', msgColor: '#1d4ed8', border: '#bfdbfe', glow: 'rgba(37,99,235,0.12)',
  },
  event: {
    accent: '#7c3aed', softBg: '#faf5ff', iconBg: '#ede9fe', iconColor: '#7c3aed',
    titleColor: '#4c1d95', msgColor: '#5b21b6', border: '#ddd6fe', glow: 'rgba(124,58,237,0.12)',
  },
  system: {
    accent: '#475569', softBg: '#f8fafc', iconBg: '#f1f5f9', iconColor: '#475569',
    titleColor: '#0f172a', msgColor: '#334155', border: '#e2e8f0', glow: 'rgba(71,85,105,0.10)',
  },
};

/* ══════════════════════════════════════════════
   SVG ICONS
══════════════════════════════════════════════ */
const ToastIcon = ({ type }) => {
  const s = { width: 18, height: 18, display: 'block' };
  if (type === 'success') return (
    <svg style={s} viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
      <path d="M4 10.5l4 4 8-8"/>
    </svg>
  );
  if (type === 'error') return (
    <svg style={s} viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round">
      <path d="M6 6l8 8M14 6l-8 8"/>
    </svg>
  );
  if (type === 'warning') return (
    <svg style={s} viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
      <path d="M10 8v4M10 14h.01M3.5 17h13L10 3 3.5 17z"/>
    </svg>
  );
  if (type === 'event') return (
    <svg style={s} viewBox="0 0 20 20" fill="currentColor">
      <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z"/>
    </svg>
  );
  if (type === 'system') return (
    <svg style={s} viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
      <rect x="2" y="3" width="16" height="11" rx="2"/>
      <path d="M7 18h6M10 14v4"/>
    </svg>
  );
  return (
    <svg style={s} viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round">
      <circle cx="10" cy="10" r="7.5"/>
      <path d="M10 9v5M10 7v.01"/>
    </svg>
  );
};

/* ══════════════════════════════════════════════
   TOAST ITEM
══════════════════════════════════════════════ */
function ToastItem({ notification, onRemove }) {
  const { id, type, title, message, duration, persistent } = notification;
  const [phase, setPhase] = useState('entering');
  const [paused, setPaused] = useState(false);
  const t = T[type] || T.info;

  useEffect(() => {
    const t1 = setTimeout(() => setPhase('visible'), 10);
    return () => clearTimeout(t1);
  }, []);

  const dismiss = () => {
    setPhase('leaving');
    setTimeout(() => onRemove(id), 350);
  };

  const enterStyle  = { opacity: 0, transform: 'translateX(24px) scale(0.96)' };
  const visibleStyle = { opacity: 1, transform: 'translateX(0) scale(1)' };
  const leaveStyle  = { opacity: 0, transform: 'translateX(24px) scale(0.95)' };
  const currentStyle = phase === 'entering' ? enterStyle : phase === 'leaving' ? leaveStyle : visibleStyle;

  return (
    <div
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      style={{
        ...currentStyle,
        position: 'relative', display: 'flex', alignItems: 'flex-start', gap: 11,
        padding: '13px 14px 15px 13px', marginBottom: 8, borderRadius: 14,
        background: '#ffffff', border: `1px solid ${t.border}`,
        boxShadow: `0 1px 3px rgba(0,0,0,0.06), 0 8px 24px ${t.glow}, 0 0 0 0.5px rgba(0,0,0,0.04)`,
        width: 340, overflow: 'hidden',
        transition: 'opacity 0.35s cubic-bezier(.22,1,.36,1), transform 0.35s cubic-bezier(.22,1,.36,1)',
        fontFamily: "'DM Sans', sans-serif",
      }}
    >
      <div style={{
        position: 'absolute', left: 0, top: 0, bottom: 0, width: 4,
        background: `linear-gradient(180deg, ${t.accent}, ${t.accent}cc)`,
        borderRadius: '14px 0 0 14px',
      }} />
      <div style={{
        width: 32, height: 32, borderRadius: 9, background: t.iconBg,
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        flexShrink: 0, color: t.iconColor, marginLeft: 4,
      }}>
        <ToastIcon type={type} />
      </div>
      <div style={{ flex: 1, minWidth: 0, paddingTop: 1 }}>
        {title && (
          <div style={{ fontSize: 13, fontWeight: 600, color: t.titleColor, lineHeight: 1.35, marginBottom: message ? 3 : 0 }}>
            {title}
          </div>
        )}
        {message && (
          <div style={{ fontSize: 12, color: t.msgColor, lineHeight: 1.55, opacity: 0.9 }}>
            {message}
          </div>
        )}
      </div>
      <button
        onClick={dismiss}
        style={{
          flexShrink: 0, background: 'none', border: 'none', cursor: 'pointer',
          width: 22, height: 22, borderRadius: 6, display: 'flex', alignItems: 'center',
          justifyContent: 'center', color: '#94a3b8', marginTop: 1,
          transition: 'background 0.15s, color 0.15s',
        }}
        onMouseEnter={e => { e.currentTarget.style.background = '#f1f5f9'; e.currentTarget.style.color = '#475569'; }}
        onMouseLeave={e => { e.currentTarget.style.background = 'none'; e.currentTarget.style.color = '#94a3b8'; }}
      >
        <svg width="12" height="12" viewBox="0 0 12 12" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
          <path d="M2 2l8 8M10 2l-8 8"/>
        </svg>
      </button>
      {!persistent && (
        <div style={{ position: 'absolute', bottom: 0, left: 0, right: 0, height: 3, background: `${t.accent}18` }}>
          <div style={{
            height: '100%',
            background: `linear-gradient(90deg, ${t.accent}99, ${t.accent})`,
            transformOrigin: 'left',
            animation: `cl-shrink ${duration}ms linear forwards`,
            animationPlayState: paused ? 'paused' : 'running',
            borderRadius: '0 0 14px 14px',
          }} />
        </div>
      )}
    </div>
  );
}

/* ══════════════════════════════════════════════
   TOAST CONTAINER
══════════════════════════════════════════════ */
function NotificationPopup() {
  const { notifications, removeNotification } = useNotification();

  return (
    <>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=DM+Sans:ital,opsz,wght@0,9..40,400;0,9..40,500;0,9..40,600&display=swap');
        @keyframes cl-shrink {
          from { transform: scaleX(1); }
          to   { transform: scaleX(0); }
        }
      `}</style>
      <div
        aria-live="polite"
        aria-label="Notifications"
        style={{
          position: 'fixed', bottom: 28, right: 28, zIndex: 9999,
          display: 'flex', flexDirection: 'column', alignItems: 'flex-end',
          pointerEvents: 'none',
        }}
      >
        {notifications.map((n) => (
          <div key={n.id} style={{ pointerEvents: 'all' }}>
            <ToastItem notification={n} onRemove={removeNotification} />
          </div>
        ))}
      </div>
    </>
  );
}

/* ══════════════════════════════════════════════
   EXPORTS - ONLY HERE! (NO export keyword above)
══════════════════════════════════════════════ */

// eslint-disable-next-line react-refresh/only-export-components
export { NotificationProvider, useNotification, notifyGlobal, NOTIFICATION_TYPES, NotificationContext };

export default NotificationPopup;