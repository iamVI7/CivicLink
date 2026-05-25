// pages/Dashboard.jsx
import React, { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { issuesAPI } from '../services/api';
import { useSocket } from '../context/SocketContext';
import toast from 'react-hot-toast';
import {
  FiCheckCircle, FiClock,
  FiMap, FiRefreshCw, FiEye, FiArrowRight, FiX, FiArrowUp,
} from 'react-icons/fi';

/* ─────────────────────────────────────────────
   CONSTANTS  (module-level — never recreated)
───────────────────────────────────────────── */

const F = "'DM Sans', sans-serif";

const STATUS_CONFIG = {
  'reported':    { label: 'Reported',    dot: '#ef4444', bg: '#fef2f2', color: '#dc2626' },
  'in-progress': { label: 'In Progress', dot: '#f59e0b', bg: '#fffbeb', color: '#d97706' },
  'resolved':    { label: 'Resolved',    dot: '#22c55e', bg: '#f0fdf4', color: '#16a34a' },
  'closed':      { label: 'Closed',      dot: '#94a3b8', bg: '#f8fafc', color: '#64748b' },
};

const FILTERS = [
  { value: 'all',         label: 'All'         },
  { value: 'reported',    label: 'Reported'    },
  { value: 'in-progress', label: 'In Progress' },
  { value: 'resolved',    label: 'Resolved'    },
];

const CATEGORY_EMOJI = {
  pothole: '🕳️', garbage: '🗑️', streetlight: '💡',
  waterlogging: '💧', encroachment: '🚧', other: '📌',
};

// Stat card definitions — static, defined once outside component
const STAT_CARDS = [
  { label: 'Total Issues',  key: 'total',      sub: 'across all statuses', color: '#0f0e0d', dotColor: '#0f0e0d', iconBg: '#f5f2ed', filterKey: 'all'         },
  { label: 'Pending',       key: 'reported',   sub: 'awaiting action',     color: '#dc2626', dotColor: '#ef4444', iconBg: '#fef2f2', filterKey: 'reported'    },
  { label: 'In Progress',   key: 'inProgress', sub: 'being worked on',     color: '#d97706', dotColor: '#f59e0b', iconBg: '#fffbeb', filterKey: 'in-progress' },
  { label: 'Resolved',      key: 'resolved',   sub: 'completed',           color: '#16a34a', dotColor: '#22c55e', iconBg: '#f0fdf4', filterKey: 'resolved'    },
];

// Reused style objects — defined once, never recreated on render
const inputStyle = {
  width: '100%', padding: '9px 12px',
  fontSize: 13, fontFamily: F,
  background: '#fafaf8', border: '1px solid #e5e0d8',
  borderRadius: 8, color: '#0f0e0d',
  outline: 'none', transition: 'border-color 0.15s',
  boxSizing: 'border-box',
};

const actionBtnBase = {
  width: 28, height: 28, borderRadius: 7,
  background: '#f5f2ed', border: 'none',
  display: 'flex', alignItems: 'center', justifyContent: 'center',
  color: '#6b6560', transition: 'all 0.12s',
};

const emptyMapLinkStyle = {
  display: 'inline-flex', alignItems: 'center', gap: 6,
  padding: '7px 16px', borderRadius: 8,
  background: '#0f0e0d', color: '#fff',
  fontSize: 12, fontWeight: 600, textDecoration: 'none',
  fontFamily: F,
};

const FETCH_BOUNDS = { neLng: 180, neLat: 90, swLng: -180, swLat: -90 };

/* ─────────────────────────────────────────────
   COMPUTE STATS  (pure function, module-level)
───────────────────────────────────────────── */
const computeStats = (list) => ({
  total:      list.length,
  reported:   list.filter(i => i.status === 'reported').length,
  inProgress: list.filter(i => i.status === 'in-progress').length,
  resolved:   list.filter(i => i.status === 'resolved').length,
});

/* ─────────────────────────────────────────────
   STATUS BADGE  (memoized)
───────────────────────────────────────────── */
const StatusBadge = React.memo(({ status }) => {
  const cfg = STATUS_CONFIG[status] ?? { label: status, dot: '#94a3b8', bg: '#f8fafc', color: '#64748b' };
  return (
    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5, padding: '3px 8px', borderRadius: 20, background: cfg.bg, color: cfg.color, fontSize: 11, fontWeight: 600, letterSpacing: '0.01em', fontFamily: F, whiteSpace: 'nowrap' }}>
      <span style={{ width: 5, height: 5, borderRadius: '50%', background: cfg.dot, flexShrink: 0 }} />
      {cfg.label}
    </span>
  );
});

/* ─────────────────────────────────────────────
   EMPTY STATE  (shared, no props)
───────────────────────────────────────────── */
const EmptyState = () => (
  <div style={{ padding: '56px 20px', textAlign: 'center' }}>
    <p style={{ fontSize: 22, margin: '0 0 6px' }}>🎉</p>
    <p style={{ fontSize: 13, fontWeight: 600, color: '#0f0e0d', margin: '0 0 4px' }}>No assigned issues</p>
    <p style={{ fontSize: 12, color: '#c4bfb8', margin: '0 0 14px' }}>You're all caught up. Check the map for new reports.</p>
    <Link to="/map" style={emptyMapLinkStyle}><FiMap size={12} /> Open Map</Link>
  </div>
);

/* ─────────────────────────────────────────────
   TABLE LOADING  (shared)
───────────────────────────────────────────── */
const TableLoading = ({ height = '56px 20px' }) => (
  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', padding: height, gap: 10 }}>
    <div style={{ width: 18, height: 18, border: '2px solid #e5e0d8', borderTopColor: '#0f0e0d', borderRadius: '50%', animation: 'db-spin 1s linear infinite' }} />
    <span style={{ fontSize: 13, color: '#c4bfb8', fontFamily: F }}>Loading…</span>
  </div>
);

/* ─────────────────────────────────────────────
   MOBILE ISSUE CARD  (memoized)
───────────────────────────────────────────── */
const IssueCard = React.memo(({ issue, onUpdateClick, onQuickResolve, resolvingId }) => {
  const isResolving = resolvingId === issue._id;
  const canResolve  = issue.status !== 'resolved' && issue.status !== 'closed';

  return (
    <div style={{ background: '#fff', border: '1px solid #ebe8e3', borderRadius: 12, padding: '14px 16px', display: 'flex', flexDirection: 'column', gap: 10 }}>
      <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 10 }}>
        <p style={{ fontSize: 13, fontWeight: 600, color: '#0f0e0d', margin: 0, lineHeight: 1.35, letterSpacing: '-0.01em', flex: 1 }}>{issue.title}</p>
        <StatusBadge status={issue.status} />
      </div>

      <p style={{ fontSize: 11.5, color: '#9ca3af', margin: 0, lineHeight: 1.5, display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>
        {issue.description}
      </p>

      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '5px 14px' }}>
        <span style={{ fontSize: 11, color: '#6b6560', display: 'inline-flex', alignItems: 'center', gap: 4 }}>
          <span style={{ fontSize: 13 }}>{CATEGORY_EMOJI[issue.category] ?? '📌'}</span>
          <span style={{ textTransform: 'capitalize', fontWeight: 500 }}>{issue.category}</span>
        </span>
        {issue.address && <span style={{ fontSize: 11, color: '#9ca3af' }}>{issue.address}</span>}
        <span style={{ fontSize: 11, color: '#c4bfb8' }}>
          {new Date(issue.createdAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: '2-digit' })}
        </span>
        <span style={{ fontSize: 11, color: '#9ca3af', display: 'inline-flex', alignItems: 'center', gap: 3 }}>
          <FiArrowUp size={10} /> {issue.upvoteCount || 0}
        </span>
      </div>

      <p style={{ fontSize: 11.5, color: '#6b6560', fontWeight: 500, margin: 0 }}>{issue.createdBy?.name || 'Anonymous'}</p>

      <div style={{ display: 'flex', gap: 8, paddingTop: 2 }}>
        <Link to={`/issue/${issue._id}`} style={{ flex: 1, height: 34, borderRadius: 8, background: '#f5f2ed', border: 'none', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6, color: '#6b6560', textDecoration: 'none', fontSize: 12, fontWeight: 600, fontFamily: F }}>
          <FiEye size={12} /> View
        </Link>
        <button onClick={() => onUpdateClick(issue)} style={{ flex: 1, height: 34, borderRadius: 8, background: '#0f0e0d', border: 'none', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6, color: '#fff', cursor: 'pointer', fontSize: 12, fontWeight: 600, fontFamily: F }}>
          <FiClock size={12} /> Update Status
        </button>
        {canResolve && (
          <button onClick={() => onQuickResolve(issue)} disabled={isResolving} title="Quick resolve" style={{ width: 34, height: 34, borderRadius: 8, flexShrink: 0, background: '#f0fdf4', border: 'none', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#16a34a', cursor: isResolving ? 'not-allowed' : 'pointer', opacity: isResolving ? 0.5 : 1, transition: 'all 0.12s' }}>
            {isResolving ? <div style={{ width: 11, height: 11, border: '1.5px solid #16a34a', borderTopColor: 'transparent', borderRadius: '50%', animation: 'db-spin 1s linear infinite' }} /> : <FiCheckCircle size={13} />}
          </button>
        )}
      </div>
    </div>
  );
});

/* ─────────────────────────────────────────────
   TABLE ROW  (memoized)
───────────────────────────────────────────── */
const IssueRow = React.memo(({ issue, onUpdateClick, onQuickResolve, resolvingId }) => {
  const isResolving = resolvingId === issue._id;
  const canResolve  = issue.status !== 'resolved' && issue.status !== 'closed';

  return (
    <tr className="db-row" style={{ borderBottom: '1px solid #f9f8f6', transition: 'background 0.1s' }}>
      <td style={{ padding: '13px 16px', maxWidth: 200 }}>
        <p style={{ fontSize: 12.5, fontWeight: 600, color: '#0f0e0d', margin: '0 0 2px', lineHeight: 1.35, letterSpacing: '-0.01em' }}>{issue.title}</p>
        <p style={{ fontSize: 11, color: '#c4bfb8', margin: 0, overflow: 'hidden', display: '-webkit-box', WebkitLineClamp: 1, WebkitBoxOrient: 'vertical' }}>{issue.description}</p>
      </td>
      <td style={{ padding: '13px 16px', whiteSpace: 'nowrap' }}>
        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5, fontSize: 12, color: '#6b6560' }}>
          <span>{CATEGORY_EMOJI[issue.category] ?? '📌'}</span>
          <span style={{ textTransform: 'capitalize', fontWeight: 500 }}>{issue.category}</span>
        </span>
      </td>
      <td style={{ padding: '13px 16px', maxWidth: 140 }}>
        <span style={{ fontSize: 11, color: '#9ca3af', display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>{issue.address}</span>
      </td>
      <td style={{ padding: '13px 16px', whiteSpace: 'nowrap' }}>
        <span style={{ fontSize: 11.5, color: '#6b6560', fontWeight: 500 }}>{issue.createdBy?.name || 'Anonymous'}</span>
      </td>
      <td style={{ padding: '13px 16px', whiteSpace: 'nowrap' }}>
        <span style={{ fontSize: 11, color: '#c4bfb8' }}>
          {new Date(issue.createdAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: '2-digit' })}
        </span>
      </td>
      <td style={{ padding: '13px 16px' }}><StatusBadge status={issue.status} /></td>
      <td style={{ padding: '13px 16px' }}>
        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4, fontSize: 11.5, color: '#9ca3af', fontWeight: 500 }}>
          <FiArrowUp size={11} />{issue.upvoteCount || 0}
        </span>
      </td>
      <td style={{ padding: '13px 16px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
          <Link to={`/issue/${issue._id}`} className="db-action" style={{ ...actionBtnBase, textDecoration: 'none' }}>
            <FiEye size={12} />
          </Link>
          <button onClick={() => onUpdateClick(issue)} className="db-action" style={{ ...actionBtnBase, cursor: 'pointer' }}>
            <FiClock size={12} />
          </button>
          {canResolve && (
            <button onClick={() => onQuickResolve(issue)} disabled={isResolving} className="db-resolve" title="Quick resolve" style={{ ...actionBtnBase, background: '#f0fdf4', color: '#16a34a', cursor: isResolving ? 'not-allowed' : 'pointer', opacity: isResolving ? 0.5 : 1 }}>
              {isResolving
                ? <div style={{ width: 10, height: 10, border: '1.5px solid #16a34a', borderTopColor: 'transparent', borderRadius: '50%', animation: 'db-spin 1s linear infinite' }} />
                : <FiCheckCircle size={12} />
              }
            </button>
          )}
        </div>
      </td>
    </tr>
  );
});

/* ─────────────────────────────────────────────
   MAIN COMPONENT
───────────────────────────────────────────── */
const Dashboard = () => {
  const { user }   = useAuth();
  const { socket } = useSocket();

  const [issues,          setIssues]          = useState([]);
  const [loading,         setLoading]         = useState(true);
  const [stats,           setStats]           = useState({ total: 0, reported: 0, inProgress: 0, resolved: 0 });
  const [filter,          setFilter]          = useState('all');
  const [selectedIssue,   setSelectedIssue]   = useState(null);
  const [showStatusModal, setShowStatusModal] = useState(false);
  const [updating,        setUpdating]        = useState(false);
  const [newStatus,       setNewStatus]       = useState('');
  const [statusComment,   setStatusComment]   = useState('');
  const [refreshing,      setRefreshing]      = useState(false);
  const [lastUpdated,     setLastUpdated]     = useState(null);
  const [resolvingId,     setResolvingId]     = useState(null);

  // Guard against refresh spam
  const refreshingRef = useRef(false);

  /* ── filteredIssues derived — no extra state or effect ── */
  const filteredIssues = useMemo(
    () => filter === 'all' ? issues : issues.filter(i => i.status === filter),
    [filter, issues],
  );

  /* ── Single helper: update issues + recompute stats in one setState ── */
  const applyIssueUpdate = useCallback((updater) => {
    setIssues(prev => {
      const next = updater(prev);
      setStats(computeStats(next));
      return next;
    });
  }, []);

  const fetchAllIssues = useCallback(async (isRefresh = false) => {
    if (isRefresh && refreshingRef.current) return; // prevent spam
    if (isRefresh) { refreshingRef.current = true; setRefreshing(true); }
    else setLoading(true);

    try {
      const { data } = await issuesAPI.getInBounds(FETCH_BOUNDS);
      setIssues(() => { setStats(computeStats(data)); return data; });
      setLastUpdated(Date.now());
    } catch (err) {
      console.error('Fetch issues error:', err);
      toast.error('Failed to load issues');
    } finally {
      setLoading(false);
      setRefreshing(false);
      refreshingRef.current = false;
    }
  }, []);

  /* ── Initial fetch ── */
  useEffect(() => { fetchAllIssues(false); }, [fetchAllIssues]);

  /* ── Socket handlers ── */
  useEffect(() => {
    if (!socket) return;

    const onNewIssue = (issue) => applyIssueUpdate(prev => [issue, ...prev]);

    const onIssueUpdated = ({ issueId, status }) => {
      applyIssueUpdate(prev => prev.map(i => {
        if (String(i._id) !== String(issueId)) return i;
        if (i.status === status) return i;
        return { ...i, status };
      }));
    };

    socket.on('new_issue_reported', onNewIssue);
    socket.on('issue_updated',      onIssueUpdated);
    return () => {
      socket.off('new_issue_reported', onNewIssue);
      socket.off('issue_updated',      onIssueUpdated);
    };
  }, [socket, applyIssueUpdate]);

  /* ── Modal ── */
  const closeModal = useCallback(() => {
    setShowStatusModal(false);
    setSelectedIssue(null);
    setNewStatus('');
    setStatusComment('');
  }, []);

  const openUpdateModal = useCallback((issue) => {
    setSelectedIssue(issue);
    setShowStatusModal(true);
  }, []);

  /* ── Status update (optimistic) ── */
  const handleStatusUpdate = useCallback(async (e) => {
    e.preventDefault();
    if (!newStatus) { toast.error('Please select a status'); return; }

    const targetId   = selectedIssue._id;
    if (!targetId) return;
    const prevStatus = selectedIssue.status;
    const chosen     = newStatus;
    const comment    = statusComment;

    setUpdating(true);
    applyIssueUpdate(prev => prev.map(i => String(i._id) === String(targetId) ? { ...i, status: chosen } : i));
    closeModal();

    const t = toast.loading('Updating status...');
    try {
      await issuesAPI.updateStatus(targetId, { status: chosen, comment });
      toast.dismiss(t);
      toast.success('Status updated successfully!');
    } catch (err) {
      applyIssueUpdate(prev => prev.map(i => String(i._id) === String(targetId) ? { ...i, status: prevStatus } : i));
      toast.dismiss(t);
      toast.error(err.response?.data?.message || 'Failed to update status');
    } finally {
      setUpdating(false);
    }
  }, [newStatus, selectedIssue, statusComment, applyIssueUpdate, closeModal]);

  /* ── Quick resolve (optimistic) ── */
  const handleQuickResolve = useCallback(async (issue) => {
    if (resolvingId) return;
    const targetId   = issue._id;
    if (!targetId) return;
    const prevStatus = issue.status;

    setResolvingId(targetId);
    applyIssueUpdate(prev => prev.map(i => String(i._id) === String(targetId) ? { ...i, status: 'resolved' } : i));

    const t = toast.loading('Resolving…');
    try {
      await issuesAPI.updateStatus(targetId, { status: 'resolved' });
      toast.dismiss(t);
      toast.success('Marked as resolved');
    } catch (err) {
      applyIssueUpdate(prev => prev.map(i => String(i._id) === String(targetId) ? { ...i, status: prevStatus } : i));
      toast.dismiss(t);
      toast.error(err.response?.data?.message || 'Failed to resolve');
    } finally {
      setResolvingId(null);
    }
  }, [resolvingId, applyIssueUpdate]);

  /* ── Stable named handlers ── */
  const handleSetFilter          = useCallback((val) => setFilter(val), []);
  const handleRefresh            = useCallback(() => fetchAllIssues(true), [fetchAllIssues]);
  const handleNewStatusChange    = useCallback((e) => setNewStatus(e.target.value), []);
  const handleStatusCommentChange = useCallback((e) => setStatusComment(e.target.value), []);

  // Shared hover handlers — stable refs, avoid per-render allocation
  const hoverBtnEnter  = useCallback((e) => { e.currentTarget.style.background = '#f5f2ed'; e.currentTarget.style.color = '#0f0e0d'; }, []);
  const hoverBtnLeave  = useCallback((e) => { e.currentTarget.style.background = 'transparent'; e.currentTarget.style.color = '#6b6560'; }, []);
  const hoverMapEnter  = useCallback((e) => { e.currentTarget.style.background = '#2d2926'; }, []);
  const hoverMapLeave  = useCallback((e) => { e.currentTarget.style.background = '#0f0e0d'; }, []);
  const hoverCloseEnter = useCallback((e) => { e.currentTarget.style.background = '#ebe8e3'; e.currentTarget.style.color = '#0f0e0d'; }, []);
  const hoverCloseLeave = useCallback((e) => { e.currentTarget.style.background = '#f5f2ed'; e.currentTarget.style.color = '#9ca3af'; }, []);
  const hoverCancelEnter = useCallback((e) => { e.currentTarget.style.background = '#f5f2ed'; }, []);
  const hoverCancelLeave = useCallback((e) => { e.currentTarget.style.background = 'transparent'; }, []);
  const hoverSubmitEnter = useCallback((e) => { if (!updating && newStatus) e.currentTarget.style.background = '#2d2926'; }, [updating, newStatus]);
  const hoverSubmitLeave = useCallback((e) => { if (!updating && newStatus) e.currentTarget.style.background = '#0f0e0d'; }, [updating, newStatus]);

  /* ─────────── RENDER ─────────── */
  return (
    <div style={{ minHeight: '100vh', background: '#f9f9f8', paddingTop: 88, fontFamily: F }}>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=DM+Sans:ital,opsz,wght@0,9..40,300;0,9..40,400;0,9..40,500;0,9..40,600;0,9..40,700&display=swap');
        @keyframes db-spin { to { transform: rotate(360deg); } }
        .db-row:hover { background: #fafaf8 !important; }
        .db-action:hover { background: #0f0e0d !important; color: #fff !important; }
        .db-filter-btn:hover { background: #f0ede8 !important; color: #0f0e0d !important; }
        .db-input:focus { border-color: #0f0e0d !important; }
        .db-select:focus { border-color: #0f0e0d !important; }
        .db-spin { animation: db-spin 1s linear infinite; }
        .db-refreshing { opacity: 0.5; transition: opacity 0.2s; pointer-events: none; }
        .db-stat-card:hover { border-color: #d4cfc8 !important; transform: translateY(-1px); box-shadow: 0 2px 8px rgba(15,14,13,0.05) !important; }
        .db-stat-card { cursor: pointer; }
        .db-resolve:hover { background: #16a34a !important; color: #fff !important; }

        .db-table-wrap { display: block; }
        .db-cards-wrap { display: none; padding: 12px; }

        @media (max-width: 768px) {
          .db-wrap { padding: 0 16px 48px !important; }
          .db-header { flex-direction: column !important; align-items: flex-start !important; gap: 14px !important; padding-bottom: 20px !important; margin-bottom: 24px !important; }
          .db-header-btns { width: 100%; }
          .db-stats-grid { grid-template-columns: repeat(2, 1fr) !important; }
          .db-table-wrap { display: none; }
          .db-cards-wrap { display: flex; flex-direction: column; gap: 10px; }
          .db-filter-wrap { flex-wrap: wrap !important; }
        }
        @media (max-width: 480px) {
          .db-wrap { padding: 0 12px 40px !important; }
          .db-stats-grid { grid-template-columns: repeat(2, 1fr) !important; }
          .db-filter-btn { font-size: 11px !important; padding: 4px 9px !important; }
          .db-stat-val { font-size: 28px !important; }
        }
      `}</style>

      <div className="db-wrap" style={{ maxWidth: 1200, margin: '0 auto', padding: '0 32px 64px' }}>

        {/* ── Header ── */}
        <div className="db-header" style={{ display: 'flex', alignItems: 'flex-end', justifyContent: 'space-between', marginBottom: 36, paddingBottom: 28, borderBottom: '1px solid #ebe8e3' }}>
          <div>
            <p style={{ fontSize: 10, fontWeight: 700, letterSpacing: '0.2em', textTransform: 'uppercase', color: '#c4bfb8', margin: '0 0 6px' }}>Authority Dashboard</p>
            <h1 style={{ fontSize: 28, fontWeight: 700, color: '#0f0e0d', margin: 0, letterSpacing: '-0.03em', lineHeight: 1.1 }}>
              Welcome back, {user?.name?.split(' ')[0]}.
            </h1>
          </div>
          <div className="db-header-btns" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            {lastUpdated && (
              <span style={{ fontSize: 11, color: '#c4bfb8', fontFamily: F, whiteSpace: 'nowrap' }}>
                Updated {new Date(lastUpdated).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })}
              </span>
            )}
            <button
              onClick={handleRefresh}
              style={{ display: 'flex', alignItems: 'center', gap: 6, padding: '8px 14px', borderRadius: 8, border: '1px solid #e5e0d8', background: 'transparent', fontSize: 12, fontWeight: 600, color: '#6b6560', cursor: 'pointer', transition: 'all 0.15s', fontFamily: F }}
              onMouseEnter={hoverBtnEnter}
              onMouseLeave={hoverBtnLeave}
            >
              <FiRefreshCw size={12} className={refreshing ? 'db-spin' : ''} />
              {refreshing ? 'Refreshing…' : 'Refresh'}
            </button>
            <Link
              to="/map"
              style={{ display: 'inline-flex', alignItems: 'center', gap: 6, padding: '8px 14px', borderRadius: 8, background: '#0f0e0d', color: '#fff', fontSize: 12, fontWeight: 600, textDecoration: 'none', transition: 'background 0.15s', fontFamily: F }}
              onMouseEnter={hoverMapEnter}
              onMouseLeave={hoverMapLeave}
            >
              <FiMap size={12} /> View Map
            </Link>
          </div>
        </div>

        {/* ── Overview label ── */}
        <p style={{ fontSize: 10, fontWeight: 700, letterSpacing: '0.18em', textTransform: 'uppercase', color: '#c4bfb8', margin: '0 0 12px', fontFamily: F }}>
          Overview
        </p>

        {/* ── Stat cards ── */}
        <div className="db-stats-grid" style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 10, marginBottom: 36 }}>
          {STAT_CARDS.map((s) => (
            <div
              key={s.label}
              className="db-stat-card"
              onClick={() => handleSetFilter(s.filterKey)}
              style={{
                background: '#fff',
                border: filter === s.filterKey ? `1px solid ${s.dotColor}` : '1px solid #ebe8e3',
                borderRadius: 12, padding: '18px 20px',
                transition: 'border-color 0.12s, transform 0.12s, box-shadow 0.12s',
                boxShadow: filter === s.filterKey ? `0 0 0 3px ${s.iconBg}` : 'none',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: 7, marginBottom: 12 }}>
                <span style={{ width: 8, height: 8, borderRadius: '50%', background: s.dotColor, flexShrink: 0, boxShadow: `0 0 0 3px ${s.iconBg}` }} />
                <p style={{ fontSize: 10, fontWeight: 700, letterSpacing: '0.16em', textTransform: 'uppercase', color: '#c4bfb8', margin: 0, fontFamily: F }}>{s.label}</p>
              </div>
              <p className="db-stat-val" style={{ fontSize: 36, fontWeight: 700, color: s.color, margin: '0 0 4px', lineHeight: 1, letterSpacing: '-0.03em', fontFamily: F }}>
                {stats[s.key]}
              </p>
              <p style={{ fontSize: 11, color: '#c4bfb8', margin: 0, fontFamily: F }}>{s.sub}</p>
            </div>
          ))}
        </div>

        {/* ── Assigned Issues header ── */}
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', margin: '0 0 10px' }}>
          <p style={{ fontSize: 10, fontWeight: 700, letterSpacing: '0.18em', textTransform: 'uppercase', color: '#c4bfb8', margin: 0, fontFamily: F }}>Assigned Issues</p>
          <span style={{ fontSize: 11, fontWeight: 600, color: '#9ca3af', background: '#f5f2ed', borderRadius: 20, padding: '2px 10px', fontFamily: F }}>
            {filteredIssues.length} {filteredIssues.length === 1 ? 'issue' : 'issues'}
          </span>
        </div>

        {/* ── Table / Cards container ── */}
        <div className={refreshing ? 'db-refreshing' : ''} style={{ background: '#fff', borderRadius: 14, border: '1px solid #ebe8e3', overflow: 'hidden', marginBottom: 16 }}>

          {/* Filter bar */}
          <div style={{ padding: '14px 20px', borderBottom: '1px solid #f5f2ed', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10 }}>
            <div className="db-filter-wrap" style={{ display: 'flex', alignItems: 'center', gap: 3 }}>
              {FILTERS.map(f => (
                <button
                  key={f.value}
                  onClick={() => handleSetFilter(f.value)}
                  className="db-filter-btn"
                  style={{ padding: '5px 11px', borderRadius: 6, border: 'none', fontSize: 12, fontWeight: 600, cursor: 'pointer', background: filter === f.value ? '#0f0e0d' : 'transparent', color: filter === f.value ? '#fff' : '#9ca3af', transition: 'all 0.12s', fontFamily: F, whiteSpace: 'nowrap' }}
                >
                  {f.label}
                </button>
              ))}
            </div>
            <span style={{ fontSize: 11, color: '#c4bfb8', fontWeight: 500, flexShrink: 0 }}>
              {filteredIssues.length} {filteredIssues.length === 1 ? 'issue' : 'issues'}
            </span>
          </div>

          {/* ── Desktop table ── */}
          <div className="db-table-wrap" style={{ overflowX: 'auto' }}>
            {loading ? <TableLoading /> : (
              <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                <thead>
                  <tr style={{ borderBottom: '1px solid #f5f2ed' }}>
                    {['Issue', 'Category', 'Location', 'Reported By', 'Date', 'Status', 'Votes', ''].map(h => (
                      <th key={h} style={{ padding: '10px 16px', textAlign: 'left', fontSize: 10, fontWeight: 700, letterSpacing: '0.14em', textTransform: 'uppercase', color: '#c4bfb8', whiteSpace: 'nowrap', fontFamily: F }}>{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {filteredIssues.length === 0
                    ? <tr><td colSpan="8"><EmptyState /></td></tr>
                    : filteredIssues.map(issue => (
                        <IssueRow key={issue._id} issue={issue} onUpdateClick={openUpdateModal} onQuickResolve={handleQuickResolve} resolvingId={resolvingId} />
                      ))
                  }
                </tbody>
              </table>
            )}
          </div>

          {/* ── Mobile cards ── */}
          <div className="db-cards-wrap">
            {loading ? <TableLoading height="48px 0" /> : filteredIssues.length === 0 ? <EmptyState /> : (
              filteredIssues.map(issue => (
                <IssueCard key={issue._id} issue={issue} onUpdateClick={openUpdateModal} onQuickResolve={handleQuickResolve} resolvingId={resolvingId} />
              ))
            )}
          </div>

        </div>
      </div>

      {/* ── Status Update Modal ── */}
      {showStatusModal && selectedIssue && (
        <div style={{ position: 'fixed', inset: 0, zIndex: 1000, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '0 16px' }}>
          <div onClick={closeModal} style={{ position: 'fixed', inset: 0, background: 'rgba(15,14,13,0.3)', backdropFilter: 'blur(6px)', WebkitBackdropFilter: 'blur(6px)', zIndex: 0 }} />
          <div style={{ position: 'relative', zIndex: 1, width: '100%', maxWidth: 360, background: '#fff', borderRadius: 16, border: '1px solid #ebe8e3', boxShadow: '0 4px 6px rgba(0,0,0,0.04), 0 20px 60px rgba(15,14,13,0.14)', padding: '24px 22px 20px', fontFamily: F }}>

            <button onClick={closeModal} style={{ position: 'absolute', top: 14, right: 14, width: 24, height: 24, borderRadius: 6, border: 'none', background: '#f5f2ed', display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer', color: '#9ca3af' }}
              onMouseEnter={hoverCloseEnter}
              onMouseLeave={hoverCloseLeave}
            >
              <FiX size={12} />
            </button>

            <div style={{ marginBottom: 20 }}>
              <p style={{ fontSize: 10, fontWeight: 700, letterSpacing: '0.16em', textTransform: 'uppercase', color: '#c4bfb8', margin: '0 0 5px' }}>Update Status</p>
              <h3 style={{ fontSize: 15, fontWeight: 700, color: '#0f0e0d', margin: '0 0 4px', letterSpacing: '-0.02em', lineHeight: 1.3 }}>{selectedIssue.title}</h3>
              <p style={{ fontSize: 11.5, color: '#9ca3af', margin: 0, lineHeight: 1.5, display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>{selectedIssue.description}</p>
            </div>

            <div style={{ height: 1, background: '#f5f2ed', marginBottom: 18 }} />

            <form onSubmit={handleStatusUpdate}>
              <div style={{ marginBottom: 14 }}>
                <label style={{ display: 'block', fontSize: 11, fontWeight: 600, color: '#9ca3af', letterSpacing: '0.04em', textTransform: 'uppercase', marginBottom: 6 }}>New Status</label>
                <select value={newStatus} onChange={handleNewStatusChange} required className="db-select" style={{ ...inputStyle, appearance: 'none', cursor: 'pointer' }}>
                  <option value="">Select status…</option>
                  <option value="in-progress">🔄 In Progress</option>
                  <option value="resolved">✅ Resolved</option>
                  <option value="closed">🔒 Closed</option>
                </select>
              </div>

              <div style={{ marginBottom: 20 }}>
                <label style={{ display: 'block', fontSize: 11, fontWeight: 600, color: '#9ca3af', letterSpacing: '0.04em', textTransform: 'uppercase', marginBottom: 6 }}>
                  Comment <span style={{ fontWeight: 400, textTransform: 'none', letterSpacing: 0 }}>· optional</span>
                </label>
                <textarea value={statusComment} onChange={handleStatusCommentChange} rows={3} placeholder="Add context about this status change…" className="db-input" style={{ ...inputStyle, resize: 'none', lineHeight: 1.55 }} />
              </div>

              <div style={{ display: 'flex', gap: 8 }}>
                <button type="button" onClick={closeModal} disabled={updating}
                  style={{ flex: 1, height: 36, borderRadius: 8, border: '1px solid #e5e0d8', background: 'transparent', fontSize: 12.5, fontWeight: 600, color: '#6b6560', cursor: 'pointer', fontFamily: F, transition: 'background 0.12s' }}
                  onMouseEnter={hoverCancelEnter}
                  onMouseLeave={hoverCancelLeave}
                >
                  Cancel
                </button>
                <button type="submit" disabled={updating || !newStatus}
                  style={{ flex: 1, height: 36, borderRadius: 8, border: 'none', background: updating || !newStatus ? '#e5e0d8' : '#0f0e0d', fontSize: 12.5, fontWeight: 600, color: '#fff', cursor: updating || !newStatus ? 'not-allowed' : 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6, fontFamily: F, transition: 'background 0.15s' }}
                  onMouseEnter={hoverSubmitEnter}
                  onMouseLeave={hoverSubmitLeave}
                >
                  {updating
                    ? <><div style={{ width: 12, height: 12, border: '2px solid rgba(255,255,255,0.3)', borderTopColor: '#fff', borderRadius: '50%', animation: 'db-spin 1s linear infinite' }} />Updating…</>
                    : <>Update <FiArrowRight size={12} /></>
                  }
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default Dashboard;