// components/Layout/Navbar.jsx
import React, { useState, useEffect, useRef, useCallback } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useSocket } from '../../context/SocketContext';
import { notificationsAPI } from '../../services/api';
import { FiFileText } from 'react-icons/fi';
import {
  FiMap, FiHome, FiPlusCircle, FiLogOut, FiBarChart2,
  FiShield, FiUsers, FiSettings, FiMenu, FiX, FiChevronDown,
  FiBell, FiCheck, FiCheckCircle, FiAlertCircle, FiAlertTriangle,
  FiInfo, FiStar, FiTrash2, FiRefreshCw,
} from 'react-icons/fi';

/* ─────────────────────────────────────────────
   CONSTANTS
───────────────────────────────────────────── */

const NOTIFICATION_TYPE_CONFIG = {
  success: { Icon: FiCheckCircle, color: '#16a34a', bg: '#f0fdf4', border: '#bbf7d0', dot: '#16a34a' },
  error:   { Icon: FiAlertCircle,  color: '#dc2626', bg: '#fff5f5', border: '#fecaca', dot: '#dc2626' },
  warning: { Icon: FiAlertTriangle,color: '#d97706', bg: '#fffbeb', border: '#fde68a', dot: '#d97706' },
  info:    { Icon: FiInfo,         color: '#2563eb', bg: '#eff6ff', border: '#bfdbfe', dot: '#2563eb' },
  event:   { Icon: FiStar,         color: '#7c3aed', bg: '#faf5ff', border: '#ddd6fe', dot: '#7c3aed' },
  system:  { Icon: FiSettings,     color: '#475569', bg: '#f8fafc', border: '#e2e8f0', dot: '#94a3b8' },
};

const AVATAR_COLORS = [
  { bg: '#ede9fe', text: '#7c3aed' },
  { bg: '#dbeafe', text: '#2563eb' },
  { bg: '#dcfce7', text: '#16a34a' },
  { bg: '#fef3c7', text: '#d97706' },
  { bg: '#fce7f3', text: '#db2777' },
  { bg: '#e0f2fe', text: '#0284c7' },
];

const ADMIN_NAV_ITEMS = [
  { to: '/admin',          icon: FiBarChart2, label: 'Overview'  },
  { to: '/admin/users',    icon: FiUsers,     label: 'Users'     },
  { to: '/admin/issues',   icon: FiMap,       label: 'Issues'    },
  { to: '/admin/settings', icon: FiSettings,  label: 'Settings'  },
];

const MOBILE_NAV_BASE = [
  { to: '/',    icon: FiHome, label: 'Home' },
  { to: '/map', icon: FiMap,  label: 'Map'  },
];

/* ─────────────────────────────────────────────
   HELPERS
───────────────────────────────────────────── */

function timeAgo(dateStr) {
  const diffMs   = Date.now() - new Date(dateStr).getTime();
  const diffMins = Math.floor(diffMs / 60_000);
  if (diffMins < 1)  return 'just now';
  if (diffMins < 60) return `${diffMins}m ago`;
  const diffHrs = Math.floor(diffMins / 60);
  if (diffHrs < 24)  return `${diffHrs}h ago`;
  return `${Math.floor(diffHrs / 24)}d ago`;
}

function getInitials(name = '') {
  if (!name) return '?';
  return name.split(' ').map(n => n[0]).slice(0, 2).join('').toUpperCase();
}

function getAvatarColor(name = '') {
  if (!name) return { bg: '#f1f5f9', text: '#64748b' };
  return AVATAR_COLORS[name.charCodeAt(0) % AVATAR_COLORS.length];
}

/* ─────────────────────────────────────────────
   CONFIRM SIGN-OUT MODAL
───────────────────────────────────────────── */

function ConfirmSignOutModal({ onConfirm, onCancel }) {
  useEffect(() => {
    const handler = (e) => { if (e.key === 'Escape') onCancel(); };
    document.addEventListener('keydown', handler);
    return () => document.removeEventListener('keydown', handler);
  }, [onCancel]);

  return (
    <div
      onClick={onCancel}
      style={{
        position: 'fixed', inset: 0, zIndex: 9999,
        background: 'rgba(0,0,0,0.35)',
        backdropFilter: 'blur(6px)',
        WebkitBackdropFilter: 'blur(6px)',
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        fontFamily: "'DM Sans', sans-serif",
        animation: 'soFadeIn 0.18s ease forwards',
        padding: '0 16px',
      }}
    >
      <style>{`
        @keyframes soFadeIn { from { opacity:0; } to { opacity:1; } }
        @keyframes soModalPop {
          from { opacity:0; transform:scale(0.96) translateY(8px); }
          to   { opacity:1; transform:scale(1) translateY(0); }
        }
        .so-cancel-btn:hover { background:#f5f5f5 !important; }
        .so-confirm-btn:hover { background:#1a1918 !important; }
      `}</style>

      <div
        onClick={e => e.stopPropagation()}
        style={{
          background: '#fff',
          borderRadius: 16,
          boxShadow: '0 8px 48px rgba(0,0,0,0.16), 0 2px 12px rgba(0,0,0,0.08)',
          width: 370,
          maxWidth: 'calc(100vw - 32px)',
          padding: '32px 28px 24px',
          animation: 'soModalPop 0.22s cubic-bezier(0.34,1.3,0.64,1) forwards',
        }}
      >
        {/* Icon */}
        <div style={{
          width: 48, height: 48, borderRadius: 12,
          background: '#fff5f5',
          border: '1px solid #fecaca',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          marginBottom: 20,
        }}>
          <FiLogOut size={20} color="#dc2626" />
        </div>

        {/* Title */}
        <h2 style={{
          fontSize: 17, fontWeight: 700, color: '#0f0e0d',
          letterSpacing: '-0.02em', margin: '0 0 10px', lineHeight: 1.25,
        }}>
          Sign out?
        </h2>

        {/* Description */}
        <p style={{
          fontSize: 13.5, color: '#374151',
          margin: '0 0 16px', lineHeight: 1.6,
        }}>
          You will be logged out of your account and will need to sign back in to continue.
        </p>

        {/* Info box */}
        <div style={{
          background: '#f9fafb',
          border: '1px solid #f3f4f6',
          borderRadius: 10,
          padding: '12px 14px',
          marginBottom: 24,
        }}>
          {[
            'Your session will be securely ended',
            'Any unsaved changes will be lost',
          ].map((line, i) => (
            <div key={i} style={{
              display: 'flex', alignItems: 'center', gap: 8,
              fontSize: 12.5, color: '#6b7280', lineHeight: 1.5,
              marginBottom: i === 0 ? 6 : 0,
            }}>
              <div style={{
                width: 5, height: 5, borderRadius: '50%',
                background: '#d1d5db', flexShrink: 0,
              }} />
              {line}
            </div>
          ))}
        </div>

        {/* Buttons */}
        <div style={{ display: 'flex', gap: 10 }}>
          <button
            className="so-cancel-btn"
            onClick={onCancel}
            style={{
              flex: 1, height: 42, borderRadius: 10,
              border: '1.5px solid #e5e7eb', background: '#fff',
              fontSize: 13.5, fontWeight: 600, color: '#374151',
              cursor: 'pointer', transition: 'background 0.15s',
              letterSpacing: '-0.01em',
            }}
          >
            Cancel
          </button>
          <button
            className="so-confirm-btn"
            onClick={onConfirm}
            style={{
              flex: 1, height: 42, borderRadius: 10,
              border: 'none', background: '#0f0e0d',
              fontSize: 13.5, fontWeight: 600, color: '#fff',
              cursor: 'pointer', transition: 'background 0.15s',
              display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 7,
              letterSpacing: '-0.01em',
            }}
          >
            <FiLogOut size={13} />
            Sign out
          </button>
        </div>
      </div>
    </div>
  );
}

/* ─────────────────────────────────────────────
   NOTIFICATION ROW
───────────────────────────────────────────── */

function NotifRow({ notif, onRead, onDelete, onNavigate }) {
  const cfg = NOTIFICATION_TYPE_CONFIG[notif.type] || NOTIFICATION_TYPE_CONFIG.info;
  const { Icon } = cfg;
  const [hovered, setHovered] = useState(false);
  const hasLink = !!notif.link;

  const handleClick = () => {
    if (!notif.read) onRead(notif._id);
    if (hasLink) onNavigate(notif.link);
  };

  return (
    <div
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      onClick={handleClick}
      style={{
        display:'flex', alignItems:'flex-start', gap:10,
        padding:'10px 14px',
        background: hovered ? '#fafaf9' : notif.read ? '#fff' : '#fafaf9',
        borderBottom:'1px solid #f5f5f3',
        transition:'background 0.12s',
        position:'relative',
        cursor: hasLink ? 'pointer' : 'default',
      }}
    >
      {!notif.read && (
        <div style={{
          position:'absolute', left:5, top:'50%', transform:'translateY(-50%)',
          width:4, height:4, borderRadius:'50%', background: cfg.dot,
        }} />
      )}

      <div style={{
        width:32, height:32, borderRadius:8,
        background:cfg.bg, border:`1px solid ${cfg.border}`,
        display:'flex', alignItems:'center', justifyContent:'center',
        flexShrink:0, color:cfg.color,
      }}>
        <Icon size={14} />
      </div>

      <div style={{ flex:1, minWidth:0 }}>
        <p style={{
          fontSize:12, fontWeight: notif.read ? 500 : 600,
          color: notif.read ? '#4b5563' : '#0f0e0d',
          margin:'0 0 2px', lineHeight:1.4,
        }}>
          {notif.title}
        </p>
        {notif.message && (
          <p style={{
            fontSize:11, color:'#9ca3af', margin:'0 0 3px',
            lineHeight:1.45,
            display:'-webkit-box', WebkitLineClamp:2,
            WebkitBoxOrient:'vertical', overflow:'hidden',
          }}>
            {notif.message}
          </p>
        )}
        <span style={{ fontSize:10, color:'#c4bfb8', fontWeight:500 }}>
          {timeAgo(notif.createdAt)}
        </span>
      </div>

      <div style={{
        display:'flex', flexDirection:'column', gap:3, flexShrink:0,
        opacity: hovered ? 1 : 0, transition:'opacity 0.12s',
      }}>
        {!notif.read && (
          <button
            onClick={e => { e.stopPropagation(); onRead(notif._id); }}
            title="Mark read"
            style={{
              width:22, height:22, borderRadius:5,
              border:'1px solid #e5e7eb', background:'#fff',
              cursor:'pointer', display:'flex',
              alignItems:'center', justifyContent:'center',
              color:'#9ca3af',
            }}
            onMouseEnter={e => { e.currentTarget.style.borderColor='#2563eb'; e.currentTarget.style.color='#2563eb'; e.currentTarget.style.background='#eff6ff'; }}
            onMouseLeave={e => { e.currentTarget.style.borderColor='#e5e7eb'; e.currentTarget.style.color='#9ca3af'; e.currentTarget.style.background='#fff'; }}
          >
            <FiCheck size={10} />
          </button>
        )}
        <button
          onClick={e => { e.stopPropagation(); onDelete(notif._id); }}
          title="Delete"
          style={{
            width:22, height:22, borderRadius:5,
            border:'1px solid #e5e7eb', background:'#fff',
            cursor:'pointer', display:'flex',
            alignItems:'center', justifyContent:'center',
            color:'#9ca3af',
          }}
          onMouseEnter={e => { e.currentTarget.style.borderColor='#fca5a5'; e.currentTarget.style.color='#dc2626'; e.currentTarget.style.background='#fff5f5'; }}
          onMouseLeave={e => { e.currentTarget.style.borderColor='#e5e7eb'; e.currentTarget.style.color='#9ca3af'; e.currentTarget.style.background='#fff'; }}
        >
          <FiTrash2 size={10} />
        </button>
      </div>
    </div>
  );
}

/* ─────────────────────────────────────────────
   NOTIFICATION BELL
───────────────────────────────────────────── */

function NotificationBell() {
  const [open, setOpen]                   = useState(false);
  const [notifications, setNotifications] = useState([]);
  const [unread, setUnread]               = useState(0);
  const [loading, setLoading]             = useState(false);
  const [filter, setFilter]               = useState('all');
  const [refreshing, setRefreshing]       = useState(false);

  const panelRef = useRef(null);
  const navigate = useNavigate();
  const { socket } = useSocket();

  const fetchNotifications = useCallback(async (showRefresh = false) => {
    try {
      if (showRefresh) setRefreshing(true); else setLoading(true);
      const res  = await notificationsAPI.getAll();
      const data = res.data?.notifications || res.data || [];
      setNotifications(data);
      setUnread(data.filter(n => !n.read).length);
    } catch {
      setNotifications([]); setUnread(0);
    } finally {
      setLoading(false); setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    fetchNotifications();
    const interval = setInterval(() => fetchNotifications(), 30_000);
    return () => clearInterval(interval);
  }, [fetchNotifications]);

  useEffect(() => {
    if (!socket) return;
    const bumpUnread  = () => { setUnread(p => p + 1); if (open) fetchNotifications(); };
    const refetchList = () => fetchNotifications(true);
    socket.on('issue_status_updated', bumpUnread);
    socket.on('new_issue_reported',   bumpUnread);
    socket.on('upvote_milestone',     bumpUnread);
    socket.on('account_approved',     refetchList);
    socket.on('account_rejected',     refetchList);
    socket.on('account_suspended',    refetchList);
    return () => {
      socket.off('issue_status_updated', bumpUnread);
      socket.off('new_issue_reported',   bumpUnread);
      socket.off('upvote_milestone',     bumpUnread);
      socket.off('account_approved',     refetchList);
      socket.off('account_rejected',     refetchList);
      socket.off('account_suspended',    refetchList);
    };
  }, [socket, open, fetchNotifications]);

  useEffect(() => {
    const handler = e => { if (panelRef.current && !panelRef.current.contains(e.target)) setOpen(false); };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  const handleOpen      = () => { setOpen(o => !o); if (!open) fetchNotifications(); };
  const handleRead      = async (id) => {
    try {
      await notificationsAPI.markAsRead(id);
      setNotifications(p => p.map(n => n._id === id ? { ...n, read:true } : n));
      setUnread(p => Math.max(0, p - 1));
    } catch { /* silent */ }
  };
  const handleDelete    = async (id) => {
    try {
      const wasUnread = notifications.find(n => n._id === id && !n.read);
      await notificationsAPI.delete(id);
      setNotifications(p => p.filter(n => n._id !== id));
      if (wasUnread) setUnread(p => Math.max(0, p - 1));
    } catch { /* silent */ }
  };
  const handleMarkAllRead = async () => {
    try {
      await notificationsAPI.markAllAsRead();
      setNotifications(p => p.map(n => ({ ...n, read:true })));
      setUnread(0);
    } catch { /* silent */ }
  };

  const filtered = filter === 'unread' ? notifications.filter(n => !n.read) : notifications;

  return (
    <div ref={panelRef} style={{ position:'relative' }}>

      {/* Bell */}
      <button
        onClick={handleOpen}
        title="Notifications"
        style={{
          position:'relative', width:33, height:33, borderRadius:8,
          border:`1px solid ${open ? '#e5e0d8' : 'transparent'}`,
          background: open ? '#f5f2ed' : 'transparent',
          cursor:'pointer', display:'flex', alignItems:'center', justifyContent:'center',
          color: open ? '#0f0e0d' : '#9ca3af',
          transition:'all 0.15s',
        }}
        onMouseEnter={e => { e.currentTarget.style.background='#f5f2ed'; e.currentTarget.style.color='#0f0e0d'; e.currentTarget.style.borderColor='#e5e0d8'; }}
        onMouseLeave={e => { e.currentTarget.style.background= open ? '#f5f2ed' : 'transparent'; e.currentTarget.style.color= open ? '#0f0e0d' : '#9ca3af'; e.currentTarget.style.borderColor= open ? '#e5e0d8' : 'transparent'; }}
      >
        <FiBell size={15} />
        {unread > 0 && (
          <span style={{
            position:'absolute', top:3, right:3,
            minWidth:15, height:15, borderRadius:8,
            background:'#0f0e0d',
            color:'#fff', fontSize:8, fontWeight:700,
            display:'flex', alignItems:'center', justifyContent:'center',
            padding:'0 3px', border:'1.5px solid #f5f2ed',
          }}>
            {unread > 9 ? '9+' : unread}
          </span>
        )}
      </button>

      {/* Panel */}
      {open && (
        <div style={{
          position:'absolute', top:'calc(100% + 10px)', right:-8,
          width:348, background:'#fff', borderRadius:14,
          border:'1px solid #ebe8e2',
          boxShadow:'0 4px 6px -1px rgba(0,0,0,0.06), 0 20px 50px -8px rgba(0,0,0,0.12)',
          overflow:'hidden', zIndex:200,
          animation:'nbDrop 0.2s cubic-bezier(0.16,1,0.3,1) forwards',
          fontFamily:"'DM Sans', sans-serif",
        }}>
          <style>{`
            @keyframes nbDrop { from { opacity:0; transform:translateY(-6px) scale(0.98); } to { opacity:1; transform:translateY(0) scale(1); } }
            .nb-scroll::-webkit-scrollbar { width:3px; }
            .nb-scroll::-webkit-scrollbar-track { background:transparent; }
            .nb-scroll::-webkit-scrollbar-thumb { background:#e5e0d8; border-radius:4px; }
            @keyframes nbSpin { to { transform:rotate(360deg); } }
          `}</style>

          {/* Header */}
          <div style={{
            padding:'13px 14px 10px',
            borderBottom:'1px solid #f5f2ed',
            display:'flex', alignItems:'center', justifyContent:'space-between',
          }}>
            <div style={{ display:'flex', alignItems:'center', gap:7 }}>
              <span style={{ fontSize:13, fontWeight:700, color:'#0f0e0d', letterSpacing:'-0.02em' }}>
                Notifications
              </span>
              {unread > 0 && (
                <span style={{
                  fontSize:10, fontWeight:600,
                  background:'#0f0e0d', color:'#fff',
                  borderRadius:20, padding:'1px 7px',
                }}>
                  {unread} new
                </span>
              )}
            </div>
            <div style={{ display:'flex', alignItems:'center', gap:5 }}>
              <button
                onClick={() => fetchNotifications(true)}
                title="Refresh"
                style={{
                  width:26, height:26, borderRadius:6,
                  border:'1px solid #e5e0d8', background:'transparent',
                  cursor:'pointer', display:'flex', alignItems:'center', justifyContent:'center',
                  color:'#c4bfb8',
                }}
                onMouseEnter={e => { e.currentTarget.style.background='#f5f2ed'; e.currentTarget.style.color='#6b6560'; }}
                onMouseLeave={e => { e.currentTarget.style.background='transparent'; e.currentTarget.style.color='#c4bfb8'; }}
              >
                <FiRefreshCw size={11} style={{ animation: refreshing ? 'nbSpin 0.7s linear infinite' : 'none' }} />
              </button>
              {unread > 0 && (
                <button
                  onClick={handleMarkAllRead}
                  style={{
                    fontSize:11, fontWeight:600, color:'#6b6560',
                    background:'transparent', border:'1px solid #e5e0d8',
                    borderRadius:6, cursor:'pointer', padding:'3px 9px',
                    display:'flex', alignItems:'center', gap:4,
                  }}
                  onMouseEnter={e => { e.currentTarget.style.background='#f5f2ed'; e.currentTarget.style.color='#0f0e0d'; }}
                  onMouseLeave={e => { e.currentTarget.style.background='transparent'; e.currentTarget.style.color='#6b6560'; }}
                >
                  <FiCheck size={10} /> All read
                </button>
              )}
            </div>
          </div>

          {/* Filter tabs */}
          <div style={{ display:'flex', gap:3, padding:'8px 14px 7px', borderBottom:'1px solid #f5f2ed' }}>
            {[
              { key:'all',    label:'All',    count: notifications.length },
              { key:'unread', label:'Unread', count: unread },
            ].map(({ key, label, count }) => (
              <button
                key={key}
                onClick={() => setFilter(key)}
                style={{
                  display:'flex', alignItems:'center', gap:5,
                  fontSize:11.5, fontWeight:600, padding:'3px 10px',
                  borderRadius:5, border:'none', cursor:'pointer',
                  background: filter === key ? '#0f0e0d' : 'transparent',
                  color: filter === key ? '#fff' : '#9ca3af',
                  transition:'all 0.12s',
                }}
                onMouseEnter={e => { if (filter !== key) { e.currentTarget.style.background='#f5f2ed'; e.currentTarget.style.color='#4b5563'; } }}
                onMouseLeave={e => { if (filter !== key) { e.currentTarget.style.background='transparent'; e.currentTarget.style.color='#9ca3af'; } }}
              >
                {label}
                {count > 0 && (
                  <span style={{
                    fontSize:9.5, fontWeight:700,
                    minWidth:15, height:15, borderRadius:8,
                    display:'flex', alignItems:'center', justifyContent:'center',
                    background: filter === key ? 'rgba(255,255,255,0.18)' : '#f5f2ed',
                    color: filter === key ? '#fff' : '#9ca3af',
                    padding:'0 4px',
                  }}>
                    {count}
                  </span>
                )}
              </button>
            ))}
          </div>

          {/* List */}
          <div className="nb-scroll" style={{ maxHeight:310, overflowY:'auto' }}>
            {loading ? (
              <div style={{ padding:'36px 0', display:'flex', flexDirection:'column', alignItems:'center', gap:10 }}>
                <div style={{ width:20, height:20, border:'2px solid #e5e0d8', borderTopColor:'#0f0e0d', borderRadius:'50%', animation:'nbSpin 0.7s linear infinite' }} />
                <span style={{ fontSize:11.5, color:'#c4bfb8' }}>Loading…</span>
              </div>
            ) : filtered.length === 0 ? (
              <div style={{ padding:'36px 14px', display:'flex', flexDirection:'column', alignItems:'center', gap:8 }}>
                <div style={{ width:42, height:42, borderRadius:12, background:'#f5f2ed', display:'flex', alignItems:'center', justifyContent:'center' }}>
                  <FiBell size={20} color="#c4bfb8" />
                </div>
                <div style={{ textAlign:'center' }}>
                  <p style={{ fontSize:12.5, fontWeight:600, color:'#0f0e0d', margin:'0 0 3px' }}>
                    {filter === 'unread' ? 'All caught up!' : 'No notifications'}
                  </p>
                  <p style={{ fontSize:11.5, color:'#c4bfb8', margin:0 }}>
                    {filter === 'unread' ? "You've read everything." : "You're all clear for now."}
                  </p>
                </div>
              </div>
            ) : (
              filtered.map(n => (
                <NotifRow
                  key={n._id} notif={n}
                  onRead={handleRead}
                  onDelete={handleDelete}
                  onNavigate={link => { setOpen(false); navigate(link); }}
                />
              ))
            )}
          </div>

          {/* Footer */}
          {notifications.length > 0 && (
            <div style={{
              padding:'9px 14px',
              borderTop:'1px solid #f5f2ed',
              display:'flex', alignItems:'center', justifyContent:'center',
              background:'#fafaf8',
            }}>
              <Link
                to="/notifications"
                onClick={() => setOpen(false)}
                style={{
                  fontSize:12, fontWeight:600, color:'#9ca3af',
                  textDecoration:'none',
                  display:'flex', alignItems:'center', gap:4,
                  transition:'color 0.15s',
                }}
                onMouseEnter={e => (e.currentTarget.style.color = '#0f0e0d')}
                onMouseLeave={e => (e.currentTarget.style.color = '#9ca3af')}
              >
                View all notifications
                <svg width="11" height="11" viewBox="0 0 12 12" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M2.5 6h7M6.5 3l3 3-3 3" />
                </svg>
              </Link>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

/* ─────────────────────────────────────────────
   MAIN NAVBAR
───────────────────────────────────────────── */

const Navbar = () => {
  const { user, isAuthenticated, logout } = useAuth();
  const navigate  = useNavigate();
  const location  = useLocation();
  const navRef    = useRef(null);

  const [isMobileMenuOpen,    setIsMobileMenuOpen]    = useState(false);
  const [isAdminDropdownOpen, setIsAdminDropdownOpen] = useState(false);
  const [scrolled,            setScrolled]            = useState(false);
  const [showSignOutModal,    setShowSignOutModal]    = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 12);
    window.addEventListener('scroll', onScroll);
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    const handler = e => {
      if (navRef.current && !navRef.current.contains(e.target)) {
        setIsMobileMenuOpen(false);
        setIsAdminDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  useEffect(() => {
    setIsMobileMenuOpen(false);
    setIsAdminDropdownOpen(false);
  }, [location.pathname]);

  const handleLogout = () => { logout(); navigate('/'); };
  const isActive = path => location.pathname === path;

  const avatarColor = getAvatarColor(user?.name);
  const initials    = getInitials(user?.name);

  const mobileNavItems = [
    ...MOBILE_NAV_BASE,
    ...(isAuthenticated && user?.role === 'citizen'
      ? [{ to: '/my-reports', icon: FiFileText, label: 'My Reports' }]
      : []),
  ];

  return (
    <>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=DM+Sans:ital,opsz,wght@0,9..40,400;0,9..40,500;0,9..40,600;0,9..40,700&display=swap');

        .nb-root { font-family: 'DM Sans', sans-serif; }

        /* Shell */
        .nb-shell {
          transition: box-shadow 0.3s ease, background 0.3s ease, border-color 0.3s ease;
          backdrop-filter: blur(20px) saturate(160%);
          -webkit-backdrop-filter: blur(20px) saturate(160%);
        }
        .nb-shell.scrolled {
          box-shadow: 0 2px 32px rgba(15,14,13,0.07);
          backdrop-filter: blur(28px) saturate(200%);
          -webkit-backdrop-filter: blur(28px) saturate(200%);
        }

        /* Nav links — slightly larger than original */
        .nb-link {
          position: relative;
          display: inline-flex; align-items: center; gap: 5px;
          font-size: 13.5px; font-weight: 500; letter-spacing: -0.01em;
          padding: 5px 11px; border-radius: 6px;
          color: #9ca3af; text-decoration: none;
          transition: color 0.15s, background 0.15s;
        }
        .nb-link:hover { color: #0f0e0d; background: #f5f2ed; }
        .nb-link.active { color: #0f0e0d; background: #f0ede8; font-weight: 600; }

        /* Report CTA — slightly larger than original */
        .nb-cta {
          display: inline-flex; align-items: center; gap: 6px;
          font-size: 13px; font-weight: 600; letter-spacing: -0.01em;
          padding: 6px 15px; border-radius: 7px;
          background: #0f0e0d; color: #fff;
          border: none; cursor: pointer; text-decoration: none;
          transition: background 0.15s, transform 0.12s;
        }
        .nb-cta:hover { background: #2d2926; transform: translateY(-0.5px); }

        /* Admin dropdown */
        .nb-admin-drop {
          animation: nbDropIn 0.16s cubic-bezier(0.16,1,0.3,1) forwards;
          transform-origin: top right;
        }
        @keyframes nbDropIn {
          from { opacity:0; transform:scale(0.95) translateY(-4px); }
          to   { opacity:1; transform:scale(1)    translateY(0);     }
        }

        /* Mobile menu */
        .nb-mobile { animation: nbSlideDown 0.2s cubic-bezier(0.16,1,0.3,1) forwards; }
        @keyframes nbSlideDown {
          from { opacity:0; transform:translateY(-6px); }
          to   { opacity:1; transform:translateY(0);    }
        }

        /* Responsive */
        @media (max-width: 768px) {
          .nb-desktop { display: none !important; }
          .nb-hamburger { display: flex !important; }
        }
      `}</style>

      {showSignOutModal && (
        <ConfirmSignOutModal
          onConfirm={() => { setShowSignOutModal(false); handleLogout(); }}
          onCancel={()  => setShowSignOutModal(false)}
        />
      )}

      <nav ref={navRef} className="nb-root" style={{
        position:'fixed', top:12, left:0, right:0, zIndex:50,
        display:'flex', justifyContent:'center', padding:'0 10px',
      }}>
        <div
          className={`nb-shell${scrolled ? ' scrolled' : ''}`}
          style={{
            width:'100%', maxWidth:1120,
            background: scrolled ? 'rgba(245,242,237,0.92)' : 'rgba(249,249,248,0.80)',
            border: `1px solid ${scrolled ? '#e5e0d8' : 'rgba(229,224,216,0.6)'}`,
            borderRadius: 16,
          }}
        >
          <div style={{ padding:'0 24px' }}>
            <div style={{ display:'flex', alignItems:'center', justifyContent:'space-between', height:54 }}>

              {/* ── Logo ── */}
              <Link
                to="/"
                onClick={() => window.scrollTo({ top:0, behavior:'smooth' })}
                style={{
                  display:'flex', alignItems:'center', gap:10,
                  textDecoration:'none',
                }}
              >
                <div style={{
                  width:30, height:30, background:'#0f0e0d',
                  borderRadius:8, display:'flex', alignItems:'center', justifyContent:'center',
                  flexShrink:0,
                }}>
                  <FiMap color="#fff" size={14} />
                </div>
                <span style={{ fontSize:14.5, fontWeight:700, color:'#0f0e0d', letterSpacing:'-0.03em' }}>
                  CivicLink
                </span>
              </Link>

              {/* ── Desktop nav ── */}
              <div style={{ display:'flex', alignItems:'center', gap:3 }} className="nb-desktop">
                <Link to="/"    className={`nb-link${isActive('/')    ? ' active' : ''}`}><FiHome    size={14} />Home</Link>
                <Link to="/map" className={`nb-link${isActive('/map') ? ' active' : ''}`}><FiMap     size={14} />Map</Link>

                {isAuthenticated && user?.role === 'citizen' && (
                  <Link to="/my-reports" className={`nb-link${isActive('/my-reports') ? ' active' : ''}`}>
                    <FiFileText size={14} />My Reports
                  </Link>
                )}

                {isAuthenticated && (user?.role === 'authority' || user?.role === 'admin') && (
                  <Link to="/dashboard" className={`nb-link${isActive('/dashboard') ? ' active' : ''}`}>
                    <FiBarChart2 size={14} />Dashboard
                  </Link>
                )}

                {/* Admin dropdown */}
                {isAuthenticated && user?.role === 'admin' && (
                  <div style={{ position:'relative' }}>
                    <button
                      onClick={() => setIsAdminDropdownOpen(!isAdminDropdownOpen)}
                      className={`nb-link${isAdminDropdownOpen ? ' active' : ''}`}
                      style={{ border:'none', cursor:'pointer', background: isAdminDropdownOpen ? '#f0ede8' : 'transparent' }}
                    >
                      <FiShield size={14} />
                      Admin
                      <FiChevronDown size={12} style={{ transition:'transform 0.2s', transform: isAdminDropdownOpen ? 'rotate(180deg)' : 'none', marginLeft:1 }} />
                    </button>

                    {isAdminDropdownOpen && (
                      <div className="nb-admin-drop" style={{
                        position:'absolute', right:0, top:'calc(100% + 8px)',
                        width:180, background:'#fff', borderRadius:11,
                        border:'1px solid #ebe8e2',
                        boxShadow:'0 4px 24px rgba(15,14,13,0.09)',
                        padding:'5px', zIndex:50, overflow:'hidden',
                      }}>
                        {ADMIN_NAV_ITEMS.map(item => (
                          <Link
                            key={item.to} to={item.to}
                            onClick={() => setIsAdminDropdownOpen(false)}
                            style={{
                              display:'flex', alignItems:'center', gap:8,
                              padding:'8px 11px', borderRadius:8,
                              fontSize:13.5, color:'#4b5563', textDecoration:'none',
                              transition:'background 0.12s, color 0.12s',
                            }}
                            onMouseEnter={e => { e.currentTarget.style.background='#f5f2ed'; e.currentTarget.style.color='#0f0e0d'; }}
                            onMouseLeave={e => { e.currentTarget.style.background='transparent'; e.currentTarget.style.color='#4b5563'; }}
                          >
                            <item.icon size={13} style={{ flexShrink:0 }} />
                            {item.label}
                          </Link>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </div>

              {/* ── Desktop right ── */}
              <div style={{ display:'flex', alignItems:'center', gap:9 }} className="nb-desktop">
                {isAuthenticated ? (
                  <>
                    <Link to="/report" className="nb-cta">
                      <FiPlusCircle size={13} />Report
                    </Link>

                    <NotificationBell />

                    {/* User chip */}
                    <div style={{
                      display:'flex', alignItems:'center', gap:6,
                      padding:'4px 10px 4px 4px',
                      borderRadius:8, border:'1px solid #e5e0d8',
                      background:'rgba(255,255,255,0.6)',
                    }}>
                      <div style={{
                        width:24, height:24, borderRadius:6,
                        background: avatarColor.bg, color: avatarColor.text,
                        display:'flex', alignItems:'center', justifyContent:'center',
                        fontSize:9.5, fontWeight:700, flexShrink:0, letterSpacing:'0.02em',
                      }}>
                        {initials}
                      </div>
                      <span style={{ fontSize:12.5, fontWeight:600, color:'#0f0e0d', lineHeight:1, letterSpacing:'-0.01em' }}>
                        {user?.name?.split(' ')[0]}
                      </span>
                      <span style={{ fontSize:10.5, color:'#c4bfb8', lineHeight:1, borderLeft:'1px solid #e5e0d8', paddingLeft:6, textTransform:'capitalize' }}>
                        {user?.role}
                      </span>
                    </div>

                    {/* Sign out */}
                    <button
                      onClick={() => setShowSignOutModal(true)}
                      title="Sign out"
                      style={{
                        display:'flex', alignItems:'center', gap:5,
                        padding:'7px 11px', borderRadius:8,
                        border:'1px solid #e5e0d8', background:'transparent',
                        fontSize:12.5, fontWeight:600, color:'#9ca3af',
                        cursor:'pointer', transition:'all 0.15s',
                        letterSpacing:'-0.01em',
                      }}
                      onMouseEnter={e => { e.currentTarget.style.borderColor='#fca5a5'; e.currentTarget.style.color='#dc2626'; e.currentTarget.style.background='#fff5f5'; }}
                      onMouseLeave={e => { e.currentTarget.style.borderColor='#e5e0d8'; e.currentTarget.style.color='#9ca3af'; e.currentTarget.style.background='transparent'; }}
                    >
                      <FiLogOut size={12} /> Out
                    </button>
                  </>
                ) : (
                  <div style={{ display:'flex', alignItems:'center', gap:7 }}>
                    <Link
                      to="/login"
                      style={{
                        fontSize:13.5, fontWeight:500, color:'#6b6560',
                        padding:'6px 12px', borderRadius:7,
                        textDecoration:'none', transition:'color 0.15s, background 0.15s',
                      }}
                      onMouseEnter={e => { e.currentTarget.style.color='#0f0e0d'; e.currentTarget.style.background='#f5f2ed'; }}
                      onMouseLeave={e => { e.currentTarget.style.color='#6b6560'; e.currentTarget.style.background='transparent'; }}
                    >
                      Login
                    </Link>
                    <Link to="/register" className="nb-cta">Sign up</Link>
                  </div>
                )}
              </div>

              {/* ── Mobile hamburger ── */}
              <button
                onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
                style={{
                  width:36, height:36, display:'none', alignItems:'center', justifyContent:'center',
                  borderRadius:8, border:'1px solid #e5e0d8', background:'transparent',
                  color:'#6b6560', cursor:'pointer', transition:'all 0.15s',
                }}
                className="nb-hamburger"
                onMouseEnter={e => { e.currentTarget.style.background='#f5f2ed'; e.currentTarget.style.color='#0f0e0d'; }}
                onMouseLeave={e => { e.currentTarget.style.background='transparent'; e.currentTarget.style.color='#6b6560'; }}
              >
                {isMobileMenuOpen ? <FiX size={17} /> : <FiMenu size={17} />}
              </button>

            </div>

            {/* ── Mobile menu ── */}
            {isMobileMenuOpen && (
              <div className="nb-mobile" style={{
                borderTop:'1px solid #f0ede8', padding:'10px 0 14px',
              }}>
                <div style={{ display:'flex', flexDirection:'column', gap:2 }}>
                  {mobileNavItems.map(item => (
                    <Link
                      key={item.to} to={item.to}
                      onClick={() => setIsMobileMenuOpen(false)}
                      style={{
                        display:'flex', alignItems:'center', gap:10,
                        padding:'10px 8px', borderRadius:9,
                        fontSize:14, fontWeight: isActive(item.to) ? 600 : 500,
                        color: isActive(item.to) ? '#0f0e0d' : '#6b6560',
                        background: isActive(item.to) ? '#f0ede8' : 'transparent',
                        textDecoration:'none', transition:'background 0.12s',
                      }}
                      onMouseEnter={e => { if (!isActive(item.to)) e.currentTarget.style.background='#f5f2ed'; }}
                      onMouseLeave={e => { if (!isActive(item.to)) e.currentTarget.style.background='transparent'; }}
                    >
                      <item.icon size={15} /> {item.label}
                    </Link>
                  ))}

                  {isAuthenticated ? (
                    <>
                      <Link
                        to="/report"
                        onClick={() => setIsMobileMenuOpen(false)}
                        className="nb-cta"
                        style={{ marginTop:4, borderRadius:9, padding:'10px 14px' }}
                      >
                        <FiPlusCircle size={15} /> Report Issue
                      </Link>

                      {(user?.role === 'authority' || user?.role === 'admin') && (
                        <Link
                          to="/dashboard"
                          onClick={() => setIsMobileMenuOpen(false)}
                          style={{
                            display:'flex', alignItems:'center', gap:10,
                            padding:'10px 8px', borderRadius:9,
                            fontSize:14, fontWeight:500, color:'#6b6560',
                            textDecoration:'none',
                          }}
                          onMouseEnter={e => { e.currentTarget.style.background='#f5f2ed'; }}
                          onMouseLeave={e => { e.currentTarget.style.background='transparent'; }}
                        >
                          <FiBarChart2 size={15} /> Dashboard
                        </Link>
                      )}

                      {user?.role === 'admin' && (
                        <>
                          <p style={{ fontSize:10.5, fontWeight:700, color:'#c4bfb8', textTransform:'uppercase', letterSpacing:'0.16em', padding:'10px 8px 4px', margin:0 }}>
                            Admin
                          </p>
                          {ADMIN_NAV_ITEMS.map(item => (
                            <Link
                              key={item.to} to={item.to}
                              onClick={() => setIsMobileMenuOpen(false)}
                              style={{
                                display:'flex', alignItems:'center', gap:10,
                                padding:'9px 8px 9px 22px', borderRadius:9,
                                fontSize:13.5, fontWeight:500, color:'#6b6560',
                                textDecoration:'none',
                              }}
                              onMouseEnter={e => { e.currentTarget.style.background='#f5f2ed'; }}
                              onMouseLeave={e => { e.currentTarget.style.background='transparent'; }}
                            >
                              <item.icon size={14} /> {item.label}
                            </Link>
                          ))}
                        </>
                      )}

                      <Link
                        to="/notifications"
                        onClick={() => setIsMobileMenuOpen(false)}
                        style={{
                          display:'flex', alignItems:'center', gap:10,
                          padding:'10px 8px', borderRadius:9,
                          fontSize:14, fontWeight:500, color:'#6b6560',
                          textDecoration:'none',
                        }}
                        onMouseEnter={e => { e.currentTarget.style.background='#f5f2ed'; }}
                        onMouseLeave={e => { e.currentTarget.style.background='transparent'; }}
                      >
                        <FiBell size={15} /> Notifications
                      </Link>

                      {/* User + sign out */}
                      <div style={{
                        display:'flex', alignItems:'center', justifyContent:'space-between',
                        padding:'12px 8px 2px', marginTop:6,
                        borderTop:'1px solid #f0ede8',
                      }}>
                        <div style={{ display:'flex', alignItems:'center', gap:10 }}>
                          <div style={{
                            width:32, height:32, borderRadius:9,
                            background: avatarColor.bg, color: avatarColor.text,
                            display:'flex', alignItems:'center', justifyContent:'center',
                            fontSize:11.5, fontWeight:700, flexShrink:0,
                          }}>
                            {initials}
                          </div>
                          <div>
                            <p style={{ fontSize:13.5, fontWeight:600, color:'#0f0e0d', margin:0, lineHeight:1.3, letterSpacing:'-0.01em' }}>
                              {user?.name}
                            </p>
                            <p style={{ fontSize:10.5, color:'#c4bfb8', margin:0, textTransform:'capitalize', letterSpacing:'0.04em' }}>
                              {user?.role}
                            </p>
                          </div>
                        </div>
                        <button
                          onClick={() => { setIsMobileMenuOpen(false); setShowSignOutModal(true); }}
                          style={{
                            display:'flex', alignItems:'center', gap:5,
                            padding:'7px 12px', borderRadius:7,
                            border:'1px solid #fca5a5', background:'#fff5f5',
                            fontSize:12.5, fontWeight:600, color:'#dc2626',
                            cursor:'pointer',
                          }}
                        >
                          <FiLogOut size={12} /> Logout
                        </button>
                      </div>
                    </>
                  ) : (
                    <div style={{ display:'flex', gap:7, paddingTop:8, marginTop:4, borderTop:'1px solid #f0ede8' }}>
                      <Link
                        to="/login"
                        onClick={() => setIsMobileMenuOpen(false)}
                        style={{
                          flex:1, textAlign:'center', fontSize:14, fontWeight:500,
                          color:'#6b6560', padding:'10px', borderRadius:9,
                          textDecoration:'none', transition:'background 0.12s',
                        }}
                        onMouseEnter={e => { e.currentTarget.style.background='#f5f2ed'; }}
                        onMouseLeave={e => { e.currentTarget.style.background='transparent'; }}
                      >
                        Login
                      </Link>
                      <Link
                        to="/register"
                        onClick={() => setIsMobileMenuOpen(false)}
                        className="nb-cta"
                        style={{ flex:1, justifyContent:'center', borderRadius:9, padding:'10px' }}
                      >
                        Sign up
                      </Link>
                    </div>
                  )}
                </div>
              </div>
            )}

          </div>
        </div>
      </nav>
    </>
  );
};

export default Navbar;