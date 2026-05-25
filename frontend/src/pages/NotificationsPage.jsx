import { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { notificationsAPI } from '../services/api';
import {
  FiBell, FiCheckCircle, FiAlertCircle, FiAlertTriangle,
  FiInfo, FiStar, FiSettings, FiCheck, FiTrash2,
  FiRefreshCw, FiInbox, FiFilter,
} from 'react-icons/fi';

/* ─────────────────────────────────────────────
   CONSTANTS
───────────────────────────────────────────── */

const F = "'DM Sans', sans-serif";

const typeConfig = {
  success: { Icon: FiCheckCircle,   dot: '#16a34a', bg: '#f0fdf4', border: '#bbf7d0', color: '#16a34a', label: 'Success' },
  error:   { Icon: FiAlertCircle,   dot: '#dc2626', bg: '#fef2f2', border: '#fecaca', color: '#dc2626', label: 'Alert'   },
  warning: { Icon: FiAlertTriangle, dot: '#d97706', bg: '#fffbeb', border: '#fde68a', color: '#d97706', label: 'Warning' },
  info:    { Icon: FiInfo,          dot: '#2563eb', bg: '#eff6ff', border: '#bfdbfe', color: '#2563eb', label: 'Info'    },
  event:   { Icon: FiStar,          dot: '#7c3aed', bg: '#faf5ff', border: '#ddd6fe', color: '#7c3aed', label: 'Update'  },
  system:  { Icon: FiSettings,      dot: '#64748b', bg: '#f8fafc', border: '#e2e8f0', color: '#64748b', label: 'System'  },
};

const typeOptions = ['all', 'success', 'info', 'warning', 'error', 'event', 'system'];

/* ─────────────────────────────────────────────
   HELPERS
───────────────────────────────────────────── */

function timeAgo(dateStr) {
  const diff = Date.now() - new Date(dateStr).getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 1)  return 'just now';
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24)  return `${hrs}h ago`;
  const days = Math.floor(hrs / 24);
  if (days < 30) return `${days}d ago`;
  return new Date(dateStr).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
}

function groupByDate(notifications) {
  const groups = {};
  notifications.forEach(n => {
    const d         = new Date(n.createdAt);
    const today     = new Date();
    const yesterday = new Date(today);
    yesterday.setDate(today.getDate() - 1);
    let label;
    if (d.toDateString() === today.toDateString())     label = 'Today';
    else if (d.toDateString() === yesterday.toDateString()) label = 'Yesterday';
    else label = d.toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' });
    if (!groups[label]) groups[label] = [];
    groups[label].push(n);
  });
  return groups;
}

/* ─────────────────────────────────────────────
   CLEAR ALL MODAL
───────────────────────────────────────────── */

function ClearAllModal({ count, onConfirm, onCancel }) {
  return (
    <div
      onClick={onCancel}
      style={{
        position: 'fixed', inset: 0, zIndex: 1000,
        display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 20,
        background: 'rgba(15,14,13,0.28)',
        backdropFilter: 'blur(6px)', WebkitBackdropFilter: 'blur(6px)',
        fontFamily: F,
      }}
    >
      <div
        onClick={e => e.stopPropagation()}
        style={{
          background: '#fff', borderRadius: 14, border: '1px solid #ebe8e3',
          boxShadow: '0 4px 6px rgba(0,0,0,0.04), 0 20px 60px rgba(15,14,13,0.14)',
          padding: '22px 20px 18px', width: '100%', maxWidth: 340,
        }}
      >
        <div style={{ width: 32, height: 32, borderRadius: 8, background: '#fef2f2', display: 'flex', alignItems: 'center', justifyContent: 'center', marginBottom: 12 }}>
          <FiTrash2 size={15} color="#dc2626" />
        </div>
        <h2 style={{ fontSize: 14, fontWeight: 700, color: '#0f0e0d', margin: '0 0 5px', letterSpacing: '-0.02em' }}>
          Clear all notifications?
        </h2>
        <p style={{ fontSize: 12.5, color: '#9ca3af', margin: '0 0 16px', lineHeight: 1.55 }}>
          This will permanently delete{' '}
          <strong style={{ color: '#0f0e0d' }}>{count} notification{count !== 1 ? 's' : ''}</strong>.
          {' '}This action cannot be undone.
        </p>
        <div style={{ height: 1, background: '#f5f2ed', marginBottom: 14 }} />
        <div style={{ display: 'flex', gap: 7 }}>
          <button
            onClick={onCancel}
            style={{ flex: 1, height: 32, borderRadius: 7, border: '1px solid #e5e0d8', background: 'transparent', fontSize: 12, fontWeight: 600, color: '#6b6560', cursor: 'pointer', fontFamily: F, transition: 'background 0.12s' }}
            onMouseEnter={e => { e.currentTarget.style.background = '#f5f2ed'; }}
            onMouseLeave={e => { e.currentTarget.style.background = 'transparent'; }}
          >
            Cancel
          </button>
          <button
            onClick={onConfirm}
            style={{ flex: 1, height: 32, borderRadius: 7, border: 'none', background: '#dc2626', fontSize: 12, fontWeight: 600, color: '#fff', cursor: 'pointer', fontFamily: F, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 5, transition: 'background 0.12s' }}
            onMouseEnter={e => { e.currentTarget.style.background = '#b91c1c'; }}
            onMouseLeave={e => { e.currentTarget.style.background = '#dc2626'; }}
          >
            <FiTrash2 size={12} /> Delete all
          </button>
        </div>
      </div>
    </div>
  );
}

/* ─────────────────────────────────────────────
   NOTIFICATION CARD
───────────────────────────────────────────── */

function NotifCard({ notif, onRead, onDelete, onNavigate }) {
  const cfg = typeConfig[notif.type] || typeConfig.info;
  const { Icon } = cfg;
  const [hovered, setHovered] = useState(false);

  const handleClick = () => {
    if (!notif.read) onRead(notif._id);
    if (notif.link) onNavigate(notif.link);
  };

  return (
    <div
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      onClick={handleClick}
      style={{
        display: 'flex', alignItems: 'flex-start', gap: 12,
        padding: '13px 14px 13px 16px',
        background: hovered ? '#fafaf8' : notif.read ? '#fff' : '#fff',
        border: `1px solid ${hovered ? '#e5e0d8' : '#ebe8e3'}`,
        borderRadius: 10, marginBottom: 6,
        cursor: notif.link ? 'pointer' : 'default',
        transition: 'all 0.12s', position: 'relative',
        boxShadow: hovered ? '0 2px 8px rgba(15,14,13,0.05)' : 'none',
      }}
    >
      {/* Unread left bar */}
      {!notif.read && (
        <div style={{ position: 'absolute', left: 0, top: 10, bottom: 10, width: 3, borderRadius: '0 3px 3px 0', background: cfg.dot }} />
      )}

      {/* Icon */}
      <div style={{ width: 34, height: 34, borderRadius: 9, background: cfg.bg, border: `1px solid ${cfg.border}`, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0, color: cfg.color }}>
        <Icon size={15} />
      </div>

      {/* Content */}
      <div style={{ flex: 1, minWidth: 0 }}>
        <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 8, marginBottom: 2 }}>
          <p style={{ fontSize: 13, fontWeight: notif.read ? 500 : 700, color: notif.read ? '#6b6560' : '#0f0e0d', margin: 0, lineHeight: 1.4, letterSpacing: '-0.01em', fontFamily: F }}>
            {notif.title}
          </p>
          <span style={{ fontSize: 10.5, color: '#c4bfb8', whiteSpace: 'nowrap', fontWeight: 500, marginTop: 1, fontFamily: F }}>
            {timeAgo(notif.createdAt)}
          </span>
        </div>
        {notif.message && (
          <p style={{ fontSize: 12, color: '#9ca3af', margin: '0 0 6px', lineHeight: 1.55, fontFamily: F }}>
            {notif.message}
          </p>
        )}
        <div style={{ display: 'flex', alignItems: 'center', gap: 7 }}>
          <span style={{ fontSize: 10, fontWeight: 700, padding: '2px 7px', borderRadius: 20, background: cfg.bg, color: cfg.color, letterSpacing: '0.03em' }}>
            {cfg.label}
          </span>
          {notif.link && (
            <span style={{ fontSize: 10.5, color: '#9ca3af', fontWeight: 500, fontFamily: F }}>View →</span>
          )}
        </div>
      </div>

      {/* Actions */}
      <div style={{ display: 'flex', gap: 5, flexShrink: 0, opacity: hovered ? 1 : 0, transition: 'opacity 0.12s' }}>
        {!notif.read && (
          <button
            onClick={e => { e.stopPropagation(); onRead(notif._id); }}
            title="Mark as read"
            style={{ width: 26, height: 26, borderRadius: 6, border: '1px solid #e5e0d8', background: '#fff', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#c4bfb8', transition: 'all 0.12s' }}
            onMouseEnter={e => { e.currentTarget.style.borderColor = '#bfdbfe'; e.currentTarget.style.color = '#2563eb'; e.currentTarget.style.background = '#eff6ff'; }}
            onMouseLeave={e => { e.currentTarget.style.borderColor = '#e5e0d8'; e.currentTarget.style.color = '#c4bfb8'; e.currentTarget.style.background = '#fff'; }}
          ><FiCheck size={11} /></button>
        )}
        <button
          onClick={e => { e.stopPropagation(); onDelete(notif._id); }}
          title="Delete"
          style={{ width: 26, height: 26, borderRadius: 6, border: '1px solid #e5e0d8', background: '#fff', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#c4bfb8', transition: 'all 0.12s' }}
          onMouseEnter={e => { e.currentTarget.style.borderColor = '#fca5a5'; e.currentTarget.style.color = '#dc2626'; e.currentTarget.style.background = '#fef2f2'; }}
          onMouseLeave={e => { e.currentTarget.style.borderColor = '#e5e0d8'; e.currentTarget.style.color = '#c4bfb8'; e.currentTarget.style.background = '#fff'; }}
        ><FiTrash2 size={11} /></button>
      </div>
    </div>
  );
}

/* ─────────────────────────────────────────────
   MAIN PAGE
───────────────────────────────────────────── */

export default function NotificationsPage() {
  const navigate = useNavigate();

  const [notifications, setNotifications] = useState([]);
  const [loading,        setLoading]       = useState(true);
  const [refreshing,     setRefreshing]    = useState(false);
  const [filter,         setFilter]        = useState('all');
  const [typeFilter,     setTypeFilter]    = useState('all');
  const [showClearModal, setShowClearModal]= useState(false);

  const fetchNotifications = useCallback(async (isRefresh = false) => {
    try {
      if (isRefresh) setRefreshing(true); else setLoading(true);
      const res = await notificationsAPI.getAll();
      setNotifications(res.data?.notifications || res.data || []);
    } catch { setNotifications([]); }
    finally { setLoading(false); setRefreshing(false); }
  }, []);

  useEffect(() => { fetchNotifications(); }, [fetchNotifications]);

  useEffect(() => {
    const h = e => { if (e.key === 'Escape') setShowClearModal(false); };
    if (showClearModal) window.addEventListener('keydown', h);
    return () => window.removeEventListener('keydown', h);
  }, [showClearModal]);

  const handleRead = async (id) => {
    try {
      await notificationsAPI.markAsRead(id);
      setNotifications(prev => prev.map(n => n._id === id ? { ...n, read: true } : n));
    } catch (err) { console.error('Failed to mark as read:', err); }
  };

  const handleDelete = async (id) => {
    try {
      await notificationsAPI.delete(id);
      setNotifications(prev => prev.filter(n => n._id !== id));
    } catch (err) { console.error('Failed to delete notification:', err); }
  };

  const handleMarkAllRead = async () => {
    try {
      await notificationsAPI.markAllAsRead();
      setNotifications(prev => prev.map(n => ({ ...n, read: true })));
    } catch (err) { console.error('Failed to mark all as read:', err); }
  };

  const handleDeleteAll = async () => {
    try {
      await Promise.all(notifications.map(n => notificationsAPI.delete(n._id)));
      setNotifications([]);
      setShowClearModal(false);
    } catch (err) { console.error('Failed to delete all notifications:', err); }
  };

  const filtered = notifications
    .filter(n => filter === 'all' ? true : !n.read)
    .filter(n => typeFilter === 'all' ? true : n.type === typeFilter);

  const unreadCount = notifications.filter(n => !n.read).length;
  const grouped     = groupByDate(filtered);

  return (
    <div style={{ background: '#f9f9f8', fontFamily: F, minHeight: '100vh', paddingTop: 90, paddingBottom: 48 }}>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=DM+Sans:ital,opsz,wght@0,9..40,400;0,9..40,500;0,9..40,600;0,9..40,700&display=swap');
        @keyframes np-spin { to { transform: rotate(360deg); } }
        .np-spin { animation: np-spin 0.65s linear infinite; }
        .np-filter-btn:hover { background: #f0ede8 !important; color: #0f0e0d !important; }
      `}</style>

      {showClearModal && (
        <ClearAllModal count={notifications.length} onConfirm={handleDeleteAll} onCancel={() => setShowClearModal(false)} />
      )}

      <div style={{ maxWidth: 720, margin: '0 auto', padding: '0 32px' }}>

        {/* ── Header ── */}
        <div style={{ display: 'flex', alignItems: 'flex-end', justifyContent: 'space-between', marginBottom: 28, paddingBottom: 24, borderBottom: '1px solid #ebe8e3', flexWrap: 'wrap', gap: 16 }}>
          <div>
            <p style={{ fontSize: 10, fontWeight: 700, letterSpacing: '0.2em', textTransform: 'uppercase', color: '#c4bfb8', margin: '0 0 6px' }}>Inbox</p>
            <h1 style={{ fontSize: 26, fontWeight: 700, color: '#0f0e0d', margin: 0, letterSpacing: '-0.03em', lineHeight: 1.1 }}>Notifications</h1>
            <p style={{ fontSize: 12.5, color: '#c4bfb8', margin: '4px 0 0', fontFamily: F }}>
              {unreadCount > 0 ? `${unreadCount} unread` : 'All caught up'}
            </p>
          </div>

          <div style={{ display: 'flex', gap: 7, alignItems: 'center' }}>
            {/* Refresh */}
            <button
              onClick={() => fetchNotifications(true)}
              style={{ width: 32, height: 32, borderRadius: 7, border: '1px solid #e5e0d8', background: 'transparent', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#c4bfb8', transition: 'all 0.15s' }}
              onMouseEnter={e => { e.currentTarget.style.background = '#f5f2ed'; e.currentTarget.style.color = '#0f0e0d'; }}
              onMouseLeave={e => { e.currentTarget.style.background = 'transparent'; e.currentTarget.style.color = '#c4bfb8'; }}
            >
              <FiRefreshCw size={13} className={refreshing ? 'np-spin' : ''} />
            </button>

            {/* Mark all read */}
            {unreadCount > 0 && (
              <button
                onClick={handleMarkAllRead}
                style={{ height: 32, padding: '0 12px', borderRadius: 7, border: '1px solid #e5e0d8', background: 'transparent', color: '#6b6560', fontSize: 12, fontWeight: 600, cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 5, fontFamily: F, transition: 'all 0.15s' }}
                onMouseEnter={e => { e.currentTarget.style.background = '#f5f2ed'; e.currentTarget.style.color = '#0f0e0d'; }}
                onMouseLeave={e => { e.currentTarget.style.background = 'transparent'; e.currentTarget.style.color = '#6b6560'; }}
              >
                <FiCheck size={12} /> Mark all read
              </button>
            )}

            {/* Clear all */}
            {notifications.length > 0 && (
              <button
                onClick={() => setShowClearModal(true)}
                style={{ height: 32, padding: '0 12px', borderRadius: 7, border: '1px solid #fca5a5', background: '#fef2f2', color: '#dc2626', fontSize: 12, fontWeight: 600, cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 5, fontFamily: F, transition: 'all 0.15s' }}
                onMouseEnter={e => { e.currentTarget.style.background = '#fee2e2'; }}
                onMouseLeave={e => { e.currentTarget.style.background = '#fef2f2'; }}
              >
                <FiTrash2 size={12} /> Clear all
              </button>
            )}
          </div>
        </div>

        {/* ── Filters ── */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 20, flexWrap: 'wrap' }}>
          {/* All / Unread tabs */}
          <div style={{ display: 'flex', gap: 3, padding: '4px', background: '#fff', border: '1px solid #ebe8e3', borderRadius: 9 }}>
            {[
              { key: 'all',    label: 'All',    count: notifications.length },
              { key: 'unread', label: 'Unread', count: unreadCount },
            ].map(({ key, label, count }) => (
              <button
                key={key}
                onClick={() => setFilter(key)}
                style={{ display: 'flex', alignItems: 'center', gap: 5, fontSize: 12, fontWeight: 600, padding: '4px 10px', borderRadius: 6, border: 'none', cursor: 'pointer', background: filter === key ? '#0f0e0d' : 'transparent', color: filter === key ? '#fff' : '#9ca3af', transition: 'all 0.12s', fontFamily: F }}
              >
                {label}
                {count > 0 && (
                  <span style={{ fontSize: 9.5, fontWeight: 700, minWidth: 15, height: 15, borderRadius: 8, display: 'flex', alignItems: 'center', justifyContent: 'center', background: filter === key ? 'rgba(255,255,255,0.18)' : '#f5f2ed', color: filter === key ? '#fff' : '#9ca3af', padding: '0 4px' }}>
                    {count}
                  </span>
                )}
              </button>
            ))}
          </div>

          {/* Divider */}
          <div style={{ width: 1, height: 18, background: '#e5e0d8', flexShrink: 0 }} />

          {/* Type filter pills */}
          <div style={{ display: 'flex', alignItems: 'center', gap: 4, flexWrap: 'wrap' }}>
            <FiFilter size={11} color="#c4bfb8" />
            {typeOptions.map(t => {
              const cfg    = typeConfig[t];
              const active = typeFilter === t;
              return (
                <button
                  key={t}
                  onClick={() => setTypeFilter(t)}
                  className={active ? '' : 'np-filter-btn'}
                  style={{
                    fontSize: 11, fontWeight: 600, padding: '3px 9px', borderRadius: 20,
                    border: `1px solid ${active ? (cfg?.border || '#e5e0d8') : '#e5e0d8'}`,
                    background: active ? (cfg?.bg || '#f5f2ed') : 'transparent',
                    color: active ? (cfg?.color || '#0f0e0d') : '#9ca3af',
                    cursor: 'pointer', transition: 'all 0.12s', textTransform: 'capitalize', fontFamily: F,
                  }}
                >
                  {t}
                </button>
              );
            })}
          </div>
        </div>

        {/* ── List ── */}
        {loading ? (
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', padding: '72px 0', gap: 12 }}>
            <div style={{ width: 22, height: 22, border: '2px solid #e5e0d8', borderTopColor: '#0f0e0d', borderRadius: '50%', animation: 'np-spin 0.7s linear infinite' }} />
            <p style={{ color: '#c4bfb8', fontSize: 13, margin: 0, fontFamily: F }}>Loading notifications…</p>
          </div>
        ) : filtered.length === 0 ? (
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', padding: '60px 20px', gap: 14, textAlign: 'center' }}>
            <div style={{ width: 56, height: 56, borderRadius: 14, background: '#f5f2ed', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <FiInbox size={26} color="#c4bfb8" />
            </div>
            <div>
              <p style={{ fontSize: 14, fontWeight: 700, color: '#0f0e0d', margin: '0 0 5px', letterSpacing: '-0.01em', fontFamily: F }}>
                {filter === 'unread' ? 'All caught up!' : 'No notifications yet'}
              </p>
              <p style={{ fontSize: 12.5, color: '#c4bfb8', margin: 0, fontFamily: F }}>
                {filter === 'unread' ? "You've read everything." : "Notifications will appear here when there's activity."}
              </p>
            </div>
          </div>
        ) : (
          Object.entries(grouped).map(([date, items]) => (
            <div key={date} style={{ marginBottom: 24 }}>
              {/* Date group label */}
              <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 10 }}>
                <span style={{ fontSize: 10, fontWeight: 700, color: '#c4bfb8', textTransform: 'uppercase', letterSpacing: '0.14em', whiteSpace: 'nowrap', fontFamily: F }}>{date}</span>
                <div style={{ flex: 1, height: 1, background: '#ebe8e3' }} />
                <span style={{ fontSize: 10, color: '#c4bfb8', fontWeight: 500, fontFamily: F }}>{items.length}</span>
              </div>

              {items.map(n => (
                <NotifCard key={n._id} notif={n} onRead={handleRead} onDelete={handleDelete} onNavigate={link => navigate(link)} />
              ))}
            </div>
          ))
        )}

      </div>
    </div>
  );
}