// pages/AdminDashboard.jsx
import React, { useState, useEffect, useCallback, useMemo, useRef } from 'react';

/* ── Module-level helpers ── */
const BOUNDS = { neLng:180, neLat:90, swLng:-180, swLat:-90 };
const authHeader = () => ({ Authorization: `Bearer ${localStorage.getItem('token')}` });

/* ── Simple debounce hook ── */
function useDebounce(value, delay = 300) {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => {
    const id = setTimeout(() => setDebounced(value), delay);
    return () => clearTimeout(id);
  }, [value, delay]);
  return debounced;
}
import { Link, useLocation } from 'react-router-dom';
import { issuesAPI, adminAPI } from '../services/api';
import axios from 'axios';
import toast from 'react-hot-toast';
import { useSocket } from '../context/SocketContext';
import {
  FiUsers, FiAlertCircle, FiCheckCircle, FiClock, FiPieChart,
  FiUserCheck, FiUserX, FiUserPlus, FiShield, FiTrash2, FiEye,
  FiBarChart2, FiSettings, FiMap, FiRefreshCw, FiArrowLeft,
  FiTrendingUp, FiActivity, FiAlertTriangle, FiX, FiMenu,
  FiSearch, FiFilter, FiChevronLeft, FiChevronRight,
  FiZap, FiList, FiChevronDown, FiUnlock,
} from 'react-icons/fi';
import {
  LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  PieChart, Pie, Cell, Legend,
  BarChart, Bar,
} from 'recharts';

/* ─────────────────────────────────────────────
   SHARED STYLES
───────────────────────────────────────────── */

const F = "'DM Sans', sans-serif";

const badge = {
  role: {
    admin:     { bg: '#f5f3ff', color: '#7c3aed' },
    authority: { bg: '#f0fdf4', color: '#16a34a' },
    citizen:   { bg: '#eff6ff', color: '#2563eb' },
  },
  status: {
    reported:     { bg: '#fef2f2', color: '#dc2626', dot: '#ef4444' },
    'in-progress':{ bg: '#fffbeb', color: '#d97706', dot: '#f59e0b' },
    resolved:     { bg: '#f0fdf4', color: '#16a34a', dot: '#22c55e' },
    closed:       { bg: '#f8fafc', color: '#64748b', dot: '#94a3b8' },
  },
};

const RoleBadge = ({ role }) => {
  const t = badge.role[role] || { bg: '#f8fafc', color: '#64748b' };
  return (
    <span style={{ display:'inline-flex', alignItems:'center', padding:'2px 8px', borderRadius:20, background:t.bg, color:t.color, fontSize:11, fontWeight:600, textTransform:'capitalize', fontFamily:F }}>
      {role}
    </span>
  );
};

const StatusBadge = ({ status }) => {
  const t = badge.status[status] || badge.status.closed;
  return (
    <span style={{ display:'inline-flex', alignItems:'center', gap:5, padding:'3px 8px', borderRadius:20, background:t.bg, color:t.color, fontSize:11, fontWeight:600, fontFamily:F }}>
      <span style={{ width:5, height:5, borderRadius:'50%', background:t.dot, flexShrink:0 }} />
      {status}
    </span>
  );
};

const UserStatusBadge = ({ user }) => {
  if (user.isDeleted) {
    return (
      <span style={{ display:'inline-flex', alignItems:'center', gap:5, padding:'3px 8px', borderRadius:20, background:'#f5f5f4', color:'#78716c', fontSize:11, fontWeight:600, fontFamily:F }}>
        <span style={{ width:5, height:5, borderRadius:'50%', background:'#a8a29e', flexShrink:0 }} />
        Deleted
      </span>
    );
  }
  let bg='#f0fdf4', color='#16a34a', dot='#22c55e', label='Active';
  if (user.status==='suspended')                               { bg='#fef2f2'; color='#dc2626'; dot='#ef4444'; label='Suspended'; }
  else if (user.role==='authority'&&user.status==='pending')   { bg='#fffbeb'; color='#d97706'; dot='#f59e0b'; label='Pending';   }
  return (
    <span style={{ display:'inline-flex', alignItems:'center', gap:5, padding:'3px 8px', borderRadius:20, background:bg, color, fontSize:11, fontWeight:600, fontFamily:F }}>
      <span style={{ width:5, height:5, borderRadius:'50%', background:dot, flexShrink:0 }} />
      {label}
    </span>
  );
};

/* ─────────────────────────────────────────────
   CONFIRM MODAL
───────────────────────────────────────────── */
const ConfirmModal = ({ isOpen, onClose, onConfirm, title, message, confirmLabel='Confirm', variant='danger' }) => {
  useEffect(() => {
    if (!isOpen) return;
    const h = (e) => { if (e.key==='Escape') onClose(); };
    window.addEventListener('keydown', h);
    return () => window.removeEventListener('keydown', h);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const isDanger = variant === 'danger';

  return (
    <div
      onClick={(e) => { if (e.target===e.currentTarget) onClose(); }}
      style={{
        position:'fixed', inset:0, zIndex:1000,
        display:'flex', alignItems:'center', justifyContent:'center', padding:'0 16px',
        fontFamily:F,
      }}
    >
      <div onClick={onClose} style={{ position:'fixed', inset:0, background:'rgba(15,14,13,0.28)', backdropFilter:'blur(6px)', WebkitBackdropFilter:'blur(6px)' }} />
      <div
        onClick={e=>e.stopPropagation()}
        style={{
          position:'relative', zIndex:1,
          background:'#fff', borderRadius:14, border:'1px solid #ebe8e3',
          boxShadow:'0 4px 6px rgba(0,0,0,0.04), 0 20px 60px rgba(15,14,13,0.14)',
          padding:'22px 20px 18px', width:'100%', maxWidth:340,
        }}
      >
        <button
          onClick={onClose}
          style={{ position:'absolute', top:12, right:12, width:22, height:22, borderRadius:5, border:'none', background:'#f5f2ed', display:'flex', alignItems:'center', justifyContent:'center', cursor:'pointer', color:'#9ca3af' }}
          onMouseEnter={e=>{ e.currentTarget.style.background='#ebe8e3'; e.currentTarget.style.color='#0f0e0d'; }}
          onMouseLeave={e=>{ e.currentTarget.style.background='#f5f2ed'; e.currentTarget.style.color='#9ca3af'; }}
        >
          <FiX size={11} />
        </button>

        <div style={{ width:32, height:32, borderRadius:8, background: isDanger ? '#fef2f2' : '#fffbeb', display:'flex', alignItems:'center', justifyContent:'center', marginBottom:12 }}>
          <FiAlertTriangle size={15} color={isDanger ? '#dc2626' : '#d97706'} />
        </div>

        <h3 style={{ fontSize:13.5, fontWeight:700, color:'#0f0e0d', margin:'0 0 5px', letterSpacing:'-0.02em' }}>{title}</h3>
        <p style={{ fontSize:12, color:'#9ca3af', margin:'0 0 18px', lineHeight:1.55 }}>{message}</p>

        <div style={{ height:1, background:'#f5f2ed', marginBottom:14 }} />

        <div style={{ display:'flex', gap:7 }}>
          <button
            onClick={onClose}
            style={{ flex:1, height:32, borderRadius:7, border:'1px solid #e5e0d8', background:'transparent', fontSize:12, fontWeight:600, color:'#6b6560', cursor:'pointer', fontFamily:F }}
            onMouseEnter={e=>{ e.currentTarget.style.background='#f5f2ed'; }}
            onMouseLeave={e=>{ e.currentTarget.style.background='transparent'; }}
          >
            Cancel
          </button>
          <button
            onClick={()=>{ onConfirm(); onClose(); }}
            style={{ flex:1, height:32, borderRadius:7, border:'none', background: isDanger ? '#dc2626' : '#d97706', fontSize:12, fontWeight:600, color:'#fff', cursor:'pointer', fontFamily:F }}
            onMouseEnter={e=>{ e.currentTarget.style.opacity='0.88'; }}
            onMouseLeave={e=>{ e.currentTarget.style.opacity='1'; }}
          >
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
};

/* ─────────────────────────────────────────────
   TABLE HELPERS
───────────────────────────────────────────── */
const Th = ({ children }) => (
  <th style={{ padding:'10px 16px', textAlign:'left', fontSize:10, fontWeight:700, letterSpacing:'0.14em', textTransform:'uppercase', color:'#c4bfb8', whiteSpace:'nowrap', fontFamily:F }}>
    {children}
  </th>
);

const Td = ({ children, style={} }) => (
  <td style={{ padding:'12px 16px', ...style }}>{children}</td>
);

/* ─────────────────────────────────────────────
   ACTION BUTTON
───────────────────────────────────────────── */
const ActionBtn = ({ onClick, title, color='gray', children, disabled=false }) => {
  const colors = {
    gray:  { bg:'#f5f2ed', hover:'#0f0e0d', text:'#6b6560', hoverText:'#fff' },
    green: { bg:'#f0fdf4', hover:'#16a34a', text:'#16a34a', hoverText:'#fff' },
    red:   { bg:'#fef2f2', hover:'#dc2626', text:'#dc2626', hoverText:'#fff' },
    amber: { bg:'#fffbeb', hover:'#d97706', text:'#d97706', hoverText:'#fff' },
    blue:  { bg:'#eff6ff', hover:'#2563eb', text:'#2563eb', hoverText:'#fff' },
  };
  const c = colors[color] || colors.gray;
  return (
    <button
      onClick={onClick}
      title={title}
      disabled={disabled}
      style={{ width:28, height:28, borderRadius:7, border:'none', background:c.bg, color:c.text, display:'flex', alignItems:'center', justifyContent:'center', cursor: disabled ? 'not-allowed' : 'pointer', transition:'all 0.12s', flexShrink:0, opacity: disabled ? 0.45 : 1 }}
      onMouseEnter={e=>{ if (!disabled) { e.currentTarget.style.background=c.hover; e.currentTarget.style.color=c.hoverText; } }}
      onMouseLeave={e=>{ if (!disabled) { e.currentTarget.style.background=c.bg; e.currentTarget.style.color=c.text; } }}
    >
      {children}
    </button>
  );
};

const ActionLink = ({ to, title, color='blue', children }) => {
  const colors = {
    gray: { bg:'#f5f2ed', hover:'#0f0e0d', text:'#6b6560', hoverText:'#fff' },
    blue: { bg:'#eff6ff', hover:'#2563eb', text:'#2563eb', hoverText:'#fff' },
  };
  const c = colors[color] || colors.blue;
  return (
    <Link
      to={to}
      title={title}
      style={{ width:28, height:28, borderRadius:7, background:c.bg, color:c.text, display:'flex', alignItems:'center', justifyContent:'center', textDecoration:'none', transition:'all 0.12s', flexShrink:0 }}
      onMouseEnter={e=>{ e.currentTarget.style.background=c.hover; e.currentTarget.style.color=c.hoverText; }}
      onMouseLeave={e=>{ e.currentTarget.style.background=c.bg; e.currentTarget.style.color=c.text; }}
    >
      {children}
    </Link>
  );
};

/* ─────────────────────────────────────────────
   CARD
───────────────────────────────────────────── */
const Card = ({ children, style={} }) => (
  <div style={{ background:'#fff', borderRadius:12, border:'1px solid #ebe8e3', overflow:'hidden', ...style }}>
    {children}
  </div>
);

const CardHeader = ({ title, action }) => (
  <div style={{ display:'flex', alignItems:'center', justifyContent:'space-between', padding:'13px 18px', borderBottom:'1px solid #f5f2ed' }}>
    <span style={{ fontSize:12.5, fontWeight:700, color:'#0f0e0d', letterSpacing:'-0.01em', fontFamily:F }}>{title}</span>
    {action}
  </div>
);

/* ─────────────────────────────────────────────
   TAB NAV LINK
───────────────────────────────────────────── */
// eslint-disable-next-line no-unused-vars
const TabLink = ({ to, active, icon: Icon, label, badge: badgeCount, compact }) => (
  <Link
    to={to}
    style={{
      display:'inline-flex', alignItems:'center', gap: compact ? 0 : 6,
      padding: compact ? '7px 10px' : '6px 12px',
      borderRadius:7,
      fontSize:12.5, fontWeight:600, textDecoration:'none',
      background: active ? '#0f0e0d' : 'transparent',
      color: active ? '#fff' : '#9ca3af',
      transition:'all 0.12s', fontFamily:F,
      position:'relative',
    }}
    title={compact ? label : undefined}
    onMouseEnter={e=>{ if(!active){ e.currentTarget.style.background='#f5f2ed'; e.currentTarget.style.color='#0f0e0d'; } }}
    onMouseLeave={e=>{ if(!active){ e.currentTarget.style.background='transparent'; e.currentTarget.style.color='#9ca3af'; } }}
  >
    <Icon size={13} />
    {!compact && label}
    {badgeCount > 0 && (
      <span style={{
        fontSize:9.5, fontWeight:700,
        minWidth:16, height:16, borderRadius:8,
        display:'flex', alignItems:'center', justifyContent:'center', padding:'0 4px',
        background: active ? 'rgba(255,255,255,0.2)' : '#fef3c7',
        color: active ? '#fff' : '#d97706',
        position: compact ? 'absolute' : 'static',
        top: compact ? 2 : undefined,
        right: compact ? 2 : undefined,
      }}>
        {badgeCount}
      </span>
    )}
  </Link>
);

/* ─────────────────────────────────────────────
   RESPONSIVE HOOK
───────────────────────────────────────────── */
const useBreakpoint = () => {
  const [width, setWidth] = useState(typeof window !== 'undefined' ? window.innerWidth : 1200);
  useEffect(() => {
    const handler = () => setWidth(window.innerWidth);
    window.addEventListener('resize', handler);
    return () => window.removeEventListener('resize', handler);
  }, []);
  return {
    isMobile: width < 640,
    isTablet: width >= 640 && width < 1024,
    isDesktop: width >= 1024,
    width,
  };
};

/* ─────────────────────────────────────────────
   STAT CARD
───────────────────────────────────────────── */
const StatCard = ({ label, value, color, sub }) => (
  <div style={{ padding:'16px 18px', background:'#fff', borderRadius:12, border:'1px solid #ebe8e3' }}>
    <p style={{ fontSize:10, fontWeight:700, letterSpacing:'0.16em', textTransform:'uppercase', color:'#c4bfb8', margin:'0 0 6px', fontFamily:F }}>{label}</p>
    <p style={{ fontSize:32, fontWeight:700, color, margin:'0 0 2px', lineHeight:1, letterSpacing:'-0.03em', fontFamily:F }}>{value}</p>
    <p style={{ fontSize:11, color:'#c4bfb8', margin:0, fontFamily:F }}>{sub}</p>
  </div>
);

/* ─────────────────────────────────────────────
   PAGINATION
───────────────────────────────────────────── */
const ITEMS_PER_PAGE = 10;

const Pagination = ({ page, totalPages, onPrev, onNext, totalItems, label = 'items' }) => {
  if (totalPages <= 1) return null;
  const start = (page - 1) * ITEMS_PER_PAGE + 1;
  const end   = Math.min(page * ITEMS_PER_PAGE, totalItems);
  return (
    <div style={{ display:'flex', alignItems:'center', justifyContent:'space-between', padding:'10px 18px', borderTop:'1px solid #f5f2ed', background:'#fafaf8' }}>
      <span style={{ fontSize:11, color:'#c4bfb8', fontFamily:F }}>{start}–{end} of {totalItems} {label}</span>
      <div style={{ display:'flex', gap:6 }}>
        <button
          onClick={onPrev}
          disabled={page === 1}
          style={{ display:'flex', alignItems:'center', gap:4, padding:'5px 10px', borderRadius:7, border:'1px solid #e5e0d8', background: page === 1 ? '#fafaf8' : '#fff', fontSize:11.5, fontWeight:600, color: page === 1 ? '#c4bfb8' : '#6b6560', cursor: page === 1 ? 'not-allowed' : 'pointer', fontFamily:F, transition:'all 0.12s' }}
          onMouseEnter={e=>{ if (page > 1) { e.currentTarget.style.background='#f5f2ed'; e.currentTarget.style.color='#0f0e0d'; } }}
          onMouseLeave={e=>{ if (page > 1) { e.currentTarget.style.background='#fff'; e.currentTarget.style.color='#6b6560'; } }}
        >
          <FiChevronLeft size={12} /> Prev
        </button>
        <span style={{ display:'flex', alignItems:'center', padding:'5px 10px', borderRadius:7, border:'1px solid #e5e0d8', background:'#0f0e0d', fontSize:11.5, fontWeight:700, color:'#fff', fontFamily:F, minWidth:32, justifyContent:'center' }}>
          {page}
        </span>
        <button
          onClick={onNext}
          disabled={page === totalPages}
          style={{ display:'flex', alignItems:'center', gap:4, padding:'5px 10px', borderRadius:7, border:'1px solid #e5e0d8', background: page === totalPages ? '#fafaf8' : '#fff', fontSize:11.5, fontWeight:600, color: page === totalPages ? '#c4bfb8' : '#6b6560', cursor: page === totalPages ? 'not-allowed' : 'pointer', fontFamily:F, transition:'all 0.12s' }}
          onMouseEnter={e=>{ if (page < totalPages) { e.currentTarget.style.background='#f5f2ed'; e.currentTarget.style.color='#0f0e0d'; } }}
          onMouseLeave={e=>{ if (page < totalPages) { e.currentTarget.style.background='#fff'; e.currentTarget.style.color='#6b6560'; } }}
        >
          Next <FiChevronRight size={12} />
        </button>
      </div>
    </div>
  );
};

/* ─────────────────────────────────────────────
   EMPTY STATE
───────────────────────────────────────────── */
const EmptyState = ({ icon: Icon = FiAlertCircle, title, subtitle }) => (
  <div style={{ display:'flex', flexDirection:'column', alignItems:'center', justifyContent:'center', padding:'48px 24px', fontFamily:F }}>
    <div style={{ width:44, height:44, borderRadius:12, background:'#f5f2ed', display:'flex', alignItems:'center', justifyContent:'center', marginBottom:14 }}>
      <Icon size={20} color='#c4bfb8' />
    </div>
    <p style={{ fontSize:13.5, fontWeight:700, color:'#0f0e0d', margin:'0 0 5px', letterSpacing:'-0.01em' }}>{title}</p>
    <p style={{ fontSize:12, color:'#c4bfb8', margin:0, textAlign:'center', maxWidth:220, lineHeight:1.55 }}>{subtitle}</p>
  </div>
);

/* ─────────────────────────────────────────────
   SEARCH + FILTER BAR
───────────────────────────────────────────── */
const SearchFilterBar = ({ searchValue, onSearchChange, filters, onFilterChange, isMobile }) => (
  <div style={{ display:'flex', gap:8, padding:'12px 18px', borderBottom:'1px solid #f5f2ed', flexWrap: isMobile ? 'wrap' : 'nowrap', alignItems:'center' }}>
    <div style={{ position:'relative', flex:1, minWidth: isMobile ? '100%' : 180 }}>
      <FiSearch size={12} style={{ position:'absolute', left:10, top:'50%', transform:'translateY(-50%)', color:'#c4bfb8', pointerEvents:'none' }} />
      <input
        type="text"
        value={searchValue}
        onChange={e => onSearchChange(e.target.value)}
        placeholder={filters.placeholder || 'Search…'}
        style={{ width:'100%', paddingLeft:30, paddingRight:10, height:32, borderRadius:7, border:'1px solid #e5e0d8', background:'#fafaf8', fontSize:12, color:'#0f0e0d', fontFamily:F, outline:'none', boxSizing:'border-box', transition:'border 0.12s' }}
        onFocus={e=>{ e.currentTarget.style.borderColor='#0f0e0d'; e.currentTarget.style.background='#fff'; }}
        onBlur={e=>{ e.currentTarget.style.borderColor='#e5e0d8'; e.currentTarget.style.background='#fafaf8'; }}
      />
    </div>
    {filters.dropdowns && filters.dropdowns.map(dd => (
      <div key={dd.key} style={{ position:'relative', flexShrink:0 }}>
        <select
          value={dd.value}
          onChange={e => onFilterChange(dd.key, e.target.value)}
          style={{ appearance:'none', WebkitAppearance:'none', padding:'0 28px 0 10px', height:32, borderRadius:7, border:'1px solid #e5e0d8', background:'#fafaf8', fontSize:11.5, color: dd.value ? '#0f0e0d' : '#9ca3af', fontFamily:F, cursor:'pointer', outline:'none', fontWeight: dd.value ? 600 : 400 }}
          onFocus={e=>{ e.currentTarget.style.borderColor='#0f0e0d'; }}
          onBlur={e=>{ e.currentTarget.style.borderColor='#e5e0d8'; }}
        >
          {dd.options.map(opt => <option key={opt.value} value={opt.value}>{opt.label}</option>)}
        </select>
        <FiChevronDown size={11} style={{ position:'absolute', right:8, top:'50%', transform:'translateY(-50%)', color:'#9ca3af', pointerEvents:'none' }} />
      </div>
    ))}
  </div>
);

/* ═══════════════════════════════════════════════════════════
   ★ ANALYTICS CHARTS — fetches from real backend endpoints
═══════════════════════════════════════════════════════════ */

const tooltipStyle = {
  background: '#fff',
  border: '1px solid #ebe8e3',
  borderRadius: 8,
  fontSize: 12,
  fontFamily: F,
  boxShadow: '0 4px 12px rgba(15,14,13,0.08)',
};

async function fetchAnalytic(path) {
  const res = await fetch(`http://localhost:5000/api/admin/analytics/${path}`, {
    headers: { Authorization: `Bearer ${localStorage.getItem('token')}` },
  });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const json = await res.json();
  return json.data;
}

function ChartCard({ title, children, action }) {
  return (
    <div style={{ background:'#fff', borderRadius:10, border:'1px solid #ebe8e3', overflow:'hidden' }}>
      <div style={{ display:'flex', alignItems:'center', justifyContent:'space-between', padding:'9px 14px', borderBottom:'1px solid #f5f2ed' }}>
        <span style={{ fontSize:11.5, fontWeight:700, color:'#0f0e0d', letterSpacing:'-0.01em', fontFamily:F }}>{title}</span>
        {action}
      </div>
      <div style={{ padding:'10px 14px 14px' }}>{children}</div>
    </div>
  );
}

function ChartSkeleton({ height = 160 }) {
  return (
    <div style={{ display:'flex', alignItems:'center', justifyContent:'center', height, gap:8 }}>
      <div style={{ width:14, height:14, border:'2px solid #e5e0d8', borderTopColor:'#0f0e0d', borderRadius:'50%', animation:'ad-spin 0.7s linear infinite' }} />
      <span style={{ fontSize:11, color:'#c4bfb8', fontFamily:F }}>Loading…</span>
    </div>
  );
}

function ChartError({ onRetry }) {
  return (
    <div style={{ display:'flex', alignItems:'center', justifyContent:'center', height:160, flexDirection:'column', gap:8 }}>
      <p style={{ fontSize:11, color:'#c4bfb8', fontFamily:F, margin:0 }}>Failed to load chart data.</p>
      <button
        onClick={onRetry}
        style={{ fontSize:11, fontWeight:600, color:'#6b6560', background:'#f5f2ed', border:'1px solid #e5e0d8', borderRadius:6, padding:'4px 10px', cursor:'pointer', fontFamily:F }}
        onMouseEnter={e=>{ e.currentTarget.style.background='#0f0e0d'; e.currentTarget.style.color='#fff'; }}
        onMouseLeave={e=>{ e.currentTarget.style.background='#f5f2ed'; e.currentTarget.style.color='#6b6560'; }}
      >
        ↻ Retry
      </button>
    </div>
  );
}

/* Chart 1 — Issues Over Time (Line) */
const IssuesOverTime = React.memo(function IssuesOverTime() {
  const [data, setData]       = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError]     = useState(false);
  const [days, setDays]       = useState(30);

  const load = useCallback(async () => {
    setLoading(true); setError(false);
    try {
      const raw = await fetchAnalytic(`issues-over-time?days=${days}`);
      setData(raw);
    } catch { setError(true); }
    finally { setLoading(false); }
  }, [days]);

  useEffect(() => { load(); }, [load]);

  const chartData = useMemo(() => data.map(d => ({
    ...d,
    label: new Date(d.date).toLocaleDateString('en-IN', { day:'2-digit', month:'short' }),
  })), [data]);

  return (
    <ChartCard
      title="Issues Over Time"
      action={
        <div style={{ display:'flex', gap:3 }}>
          {[7,14,30,90].map(d => (
            <button key={d} onClick={()=>setDays(d)} style={{
              padding:'2px 6px', borderRadius:5, fontSize:10.5, fontWeight:600, fontFamily:F,
              cursor:'pointer', border:'1px solid',
              borderColor: days===d ? '#0f0e0d' : '#e5e0d8',
              background:  days===d ? '#0f0e0d' : 'transparent',
              color:       days===d ? '#fff'    : '#9ca3af',
              transition:'all 0.1s',
            }}>{d}d</button>
          ))}
        </div>
      }
    >
      {loading ? <ChartSkeleton /> : error ? <ChartError onRetry={load} /> : (
        <ResponsiveContainer width="100%" height={160}>
          <LineChart data={chartData} margin={{ top:4, right:8, left:-28, bottom:0 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="#f5f2ed" />
            <XAxis dataKey="label" tick={{ fill:'#c4bfb8', fontSize:10, fontFamily:F }} interval={Math.max(0,Math.floor(chartData.length/7)-1)} tickLine={false} axisLine={false} />
            <YAxis allowDecimals={false} tick={{ fill:'#c4bfb8', fontSize:10, fontFamily:F }} tickLine={false} axisLine={false} />
            <Tooltip contentStyle={tooltipStyle} labelStyle={{ color:'#0f0e0d', fontWeight:700 }} itemStyle={{ color:'#16a34a' }} formatter={v=>[v,'Issues']} />
            <Line type="monotone" dataKey="count" stroke="#16a34a" strokeWidth={2} dot={false} activeDot={{ r:3, strokeWidth:0, fill:'#16a34a' }} />
          </LineChart>
        </ResponsiveContainer>
      )}
    </ChartCard>
  );
});

/* Chart 2 — Issues by Category (Donut Pie) */
const CAT_COLORS = { pothole:'#d97706', garbage:'#16a34a', streetlight:'#2563eb', waterlogging:'#0891b2', encroachment:'#7c3aed', other:'#9ca3af' };
const FALLBACK_COLORS = ['#d97706','#16a34a','#2563eb','#0891b2','#7c3aed','#dc2626','#9ca3af','#c4bfb8'];

const IssuesByCategory = React.memo(function IssuesByCategory() {
  const [data, setData]       = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError]     = useState(false);

  const load = useCallback(async () => {
    setLoading(true); setError(false);
    try {
      const raw = await fetchAnalytic('issues-by-category');
      setData(raw);
    } catch { setError(true); }
    finally { setLoading(false); }
  }, []);

  useEffect(() => { load(); }, [load]);

  const chartData = useMemo(() => data.map(d => ({ name: d.category||'Uncategorized', value: d.count })), [data]);
  const total = useMemo(() => chartData.reduce((s,d)=>s+d.value, 0), [chartData]);

  return (
    <ChartCard title="Issues by Category">
      {loading ? <ChartSkeleton height={180} /> : error ? <ChartError onRetry={load} /> : (
        <ResponsiveContainer width="100%" height={180}>
          <PieChart>
            <Pie data={chartData} cx="50%" cy="44%" outerRadius={60} innerRadius={34} dataKey="value" strokeWidth={2} stroke="#fff">
              {chartData.map((d,i) => <Cell key={i} fill={CAT_COLORS[d.name?.toLowerCase()] || FALLBACK_COLORS[i%FALLBACK_COLORS.length]} />)}
            </Pie>
            <text x="50%" y="44%" textAnchor="middle" dominantBaseline="middle" style={{ fontFamily:F }}>
              <tspan x="50%" dy="-5" fontSize="16" fontWeight="700" fill="#0f0e0d">{total}</tspan>
              <tspan x="50%" dy="14" fontSize="9" fill="#c4bfb8">total</tspan>
            </text>
            <Legend iconType="circle" iconSize={6} formatter={v=><span style={{ color:'#6b6560', fontSize:10.5, fontFamily:F, textTransform:'capitalize' }}>{v}</span>} />
            <Tooltip contentStyle={tooltipStyle} formatter={(v,name)=>[`${v} (${total?Math.round(v/total*100):0}%)`,name]} />
          </PieChart>
        </ResponsiveContainer>
      )}
    </ChartCard>
  );
});

/* Chart 3 — Issues by Status (Bar) */
const STATUS_BAR_COLORS = { reported:'#dc2626', 'in-progress':'#d97706', resolved:'#16a34a', closed:'#94a3b8' };

const IssuesByStatus = React.memo(function IssuesByStatus() {
  const [data, setData]       = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError]     = useState(false);

  const load = useCallback(async () => {
    setLoading(true); setError(false);
    try {
      const raw = await fetchAnalytic('issues-by-status');
      setData(raw);
    } catch { setError(true); }
    finally { setLoading(false); }
  }, []);

  useEffect(() => { load(); }, [load]);

  const chartData = useMemo(() => data.map(d => ({
    status: d.status||'Unknown',
    label: (d.status||'Unknown').replace('-',' ').replace(/\b\w/g,c=>c.toUpperCase()),
    count: d.count,
  })), [data]);

  return (
    <ChartCard title="Issues by Status">
      {loading ? <ChartSkeleton /> : error ? <ChartError onRetry={load} /> : (
        <ResponsiveContainer width="100%" height={160}>
          <BarChart data={chartData} margin={{ top:4, right:8, left:-28, bottom:0 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="#f5f2ed" vertical={false} />
            <XAxis dataKey="label" tick={{ fill:'#6b6560', fontSize:10.5, fontFamily:F }} tickLine={false} axisLine={false} />
            <YAxis allowDecimals={false} tick={{ fill:'#c4bfb8', fontSize:10, fontFamily:F }} tickLine={false} axisLine={false} />
            <Tooltip contentStyle={tooltipStyle} cursor={{ fill:'#f9f9f8' }} formatter={v=>[v,'Issues']} />
            <Bar dataKey="count" radius={[4,4,0,0]} maxBarSize={44}>
              {chartData.map((d,i)=><Cell key={i} fill={STATUS_BAR_COLORS[d.status]||'#c4bfb8'} />)}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      )}
    </ChartCard>
  );
});

/* ── Table loading spinner — defined outside component, never recreated ── */
const TableSpinner = () => (
  <div style={{ display:'flex', alignItems:'center', justifyContent:'center', padding:'48px 20px', gap:10 }}>
    <div style={{ width:18, height:18, border:'2px solid #e5e0d8', borderTopColor:'#0f0e0d', borderRadius:'50%', animation:'ad-spin 0.7s linear infinite' }} />
    <span style={{ fontSize:13, color:'#c4bfb8', fontFamily:F }}>Loading…</span>
  </div>
);

/* ─────────────────────────────────────────────
   MAIN COMPONENT
───────────────────────────────────────────── */
const AdminDashboard = () => {
  const location = useLocation();
  const { socket } = useSocket();
  const { isMobile, isTablet, width } = useBreakpoint();

  const getTabFromUrl = useCallback(() => location.pathname.split('/')[2] || 'overview', [location]);

  const [activeTab,  setActiveTab]  = useState(getTabFromUrl());
  const [users,      setUsers]      = useState([]);
  const [issues,     setIssues]     = useState([]);
  const [loading,    setLoading]    = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [stats,      setStats]      = useState({
    totalUsers:0, totalIssues:0, totalAuthorities:0,
    pendingAuthorities:0, reportedIssues:0, resolvedIssues:0, citizens:0, admins:0,
  });
  const [modal, setModal] = useState({ isOpen:false, title:'', message:'', confirmLabel:'Confirm', variant:'danger', onConfirm:null });

  const [userSearch,        setUserSearch]        = useState('');
  const [userRoleFilter,    setUserRoleFilter]    = useState('');
  const [issueSearch,       setIssueSearch]       = useState('');
  const [issueStatusFilter, setIssueStatusFilter] = useState('');
  const [issueSort,         setIssueSort]         = useState('newest');
  const [userPage,          setUserPage]          = useState(1);
  const [issuePage,         setIssuePage]         = useState(1);
  const [quickActionLoading, setQuickActionLoading] = useState({ approveAll: false, resolveAll: false });
  const [userActionLoading, setUserActionLoading] = useState({});
  const setUserLoading   = useCallback((id) => setUserActionLoading(p => ({ ...p, [id]: true  })), []);
  const clearUserLoading = useCallback((id) => setUserActionLoading(p => ({ ...p, [id]: false })), []);
  const [logs, setLogs] = useState([]);

  const addLog = useCallback((message) => {
    setLogs(prev => [{ id: Date.now(), message, time: new Date() }, ...prev].slice(0, 100));
  }, []);

  const refreshingRef = useRef(false);

  const openModal  = useCallback((config) => setModal({ isOpen:true, ...config }), []);
  const closeModal = useCallback(() => setModal(prev => ({ ...prev, isOpen:false })), []);

  useEffect(() => { setActiveTab(getTabFromUrl()); }, [location, getTabFromUrl]);
  useEffect(() => { fetchAllData(); }, []); // eslint-disable-line
  useEffect(() => { setUserPage(1); },  [userSearch, userRoleFilter]);
  useEffect(() => { setIssuePage(1); }, [issueSearch, issueStatusFilter, issueSort]);

  /* ── Debounced search values — filter pipeline only reacts after 300ms idle ── */
  const debouncedUserSearch  = useDebounce(userSearch,  300);
  const debouncedIssueSearch = useDebounce(issueSearch, 300);

  const fetchAllData = useCallback(async (isRefresh = false) => {
    if (isRefresh && refreshingRef.current) return; // prevent spam
    if (isRefresh) { refreshingRef.current = true; setRefreshing(true); }
    else setLoading(true);
    try {
      const [usersRes, issuesRes] = await Promise.all([
        axios.get('http://localhost:5000/api/admin/users', { headers: authHeader() }),
        issuesAPI.getInBounds(BOUNDS),
      ]);
      const ud = usersRes.data;
      const id = issuesRes.data;
      const pendingAuth = ud.filter(u=>u.role==='authority'&&u.status==='pending').length;
      const authorities = ud.filter(u=>u.role==='authority').length;
      const citizens    = ud.filter(u=>u.role==='citizen').length;
      const admins      = ud.filter(u=>u.role==='admin').length;
      const reported    = id.filter(i=>i.status==='reported').length;
      const resolved    = id.filter(i=>i.status==='resolved').length;
      setUsers(() => { setIssues(id); setStats({ totalUsers:ud.length, totalIssues:id.length, totalAuthorities:authorities, pendingAuthorities:pendingAuth, reportedIssues:reported, resolvedIssues:resolved, citizens, admins }); return ud; });
    } catch { toast.error('Failed to load dashboard data'); }
    finally { setLoading(false); setRefreshing(false); refreshingRef.current = false; }
  }, []);

  useEffect(() => {
    if (!socket) return;
    const onNewIssue = (issue) => {
      setIssues(prev => [issue, ...prev]);
      setStats(prev => ({ ...prev, totalIssues:prev.totalIssues+1, reportedIssues:prev.reportedIssues+1 }));
      toast.success(`New issue reported: "${issue.title}"`);
    };
    const onIssueUpdated = ({ issueId, status }) => {
      if (!issueId || !status) return;
      setIssues(prev => prev.map(i => {
        if (String(i._id) !== String(issueId)) return i;
        if (i.status === status) return i;
        return { ...i, status };
      }));
    };
    socket.on('new_issue_reported', onNewIssue);
    socket.on('issue_updated',      onIssueUpdated);
    return () => { socket.off('new_issue_reported', onNewIssue); socket.off('issue_updated', onIssueUpdated); };
  }, [socket]);

  const filteredUsers = useMemo(() => users.filter(u => {
    const q = debouncedUserSearch.toLowerCase();
    const matchSearch = !q || u.name?.toLowerCase().includes(q) || u.email?.toLowerCase().includes(q);
    const matchRole   = !userRoleFilter || u.role === userRoleFilter;
    return matchSearch && matchRole;
  }), [users, debouncedUserSearch, userRoleFilter]);

  const filteredIssues = useMemo(() => [...issues]
    .filter(issue => {
      const q = debouncedIssueSearch.toLowerCase();
      const matchSearch = !q || issue.title?.toLowerCase().includes(q);
      const matchStatus = !issueStatusFilter || issue.status === issueStatusFilter;
      return matchSearch && matchStatus;
    })
    .sort((a, b) => {
      if (issueSort === 'upvotes') return (b.upvoteCount || 0) - (a.upvoteCount || 0);
      return new Date(b.createdAt) - new Date(a.createdAt);
    }), [issues, debouncedIssueSearch, issueStatusFilter, issueSort]);

  const userTotalPages  = useMemo(() => Math.max(1, Math.ceil(filteredUsers.length  / ITEMS_PER_PAGE)), [filteredUsers.length]);
  const issueTotalPages = useMemo(() => Math.max(1, Math.ceil(filteredIssues.length / ITEMS_PER_PAGE)), [filteredIssues.length]);
  const pagedUsers  = useMemo(() => filteredUsers.slice( (userPage  - 1) * ITEMS_PER_PAGE, userPage  * ITEMS_PER_PAGE), [filteredUsers, userPage]);
  const pagedIssues = useMemo(() => filteredIssues.slice((issuePage - 1) * ITEMS_PER_PAGE, issuePage * ITEMS_PER_PAGE), [filteredIssues, issuePage]);

  const handleApproveAuthority = useCallback((userId, userName) => openModal({
    title:'Approve Authority', message:'Grant this user authority-level access? They will be able to manage and resolve civic issues.',
    confirmLabel:'Approve', variant:'warning',
    onConfirm: async () => {
      setUsers(prev => prev.map(u => String(u._id)===String(userId) ? { ...u, status:'active' } : u));
      try {
        await axios.put(`http://localhost:5000/api/admin/users/${userId}/approve`, {}, { headers: authHeader() });
        toast.success('Authority approved');
        addLog(`Admin approved authority (User: ${userName})`);
      } catch {
        setUsers(prev => prev.map(u => String(u._id)===String(userId) ? { ...u, status:'pending' } : u));
        toast.error('Failed to approve authority');
      }
    }
  }), [openModal, addLog]);

  const handleRejectAuthority = useCallback((userId, userName) => openModal({
    title:'Reject Authority', message:'Reject this authority request? The user will be demoted to citizen status.',
    confirmLabel:'Reject', variant:'danger',
    onConfirm: async () => {
      setUsers(prev => prev.map(u => String(u._id)===String(userId) ? { ...u, role:'citizen', status:'active' } : u));
      try {
        await axios.put(`http://localhost:5000/api/admin/users/${userId}/reject`, {}, { headers: authHeader() });
        toast.success('Authority request rejected');
        addLog(`Admin rejected authority request (User: ${userName})`);
      } catch {
        setUsers(prev => prev.map(u => String(u._id)===String(userId) ? { ...u, role:'authority', status:'pending' } : u));
        toast.error('Failed to reject authority');
      }
    }
  }), [openModal, addLog]);

  const handleSuspendUser = useCallback((userId, userName) => openModal({
    title:'Suspend User', message:'Suspend this user? They will not be able to log in or use CivicLink until reinstated.',
    confirmLabel:'Suspend', variant:'warning',
    onConfirm: async () => {
      setUserLoading(userId);
      try {
        await axios.put(`http://localhost:5000/api/admin/users/${userId}/suspend`, {}, { headers: authHeader() });
        setUsers(prev => prev.map(u => String(u._id)===String(userId) ? { ...u, status:'suspended' } : u));
        toast.success('User suspended');
        addLog(`Admin suspended user (User: ${userName})`);
      } catch { toast.error('Failed to suspend user'); }
      finally { clearUserLoading(userId); }
    }
  }), [openModal, addLog, setUserLoading, clearUserLoading]);

  const handleReinstateUser = useCallback((userId, userName) => openModal({
    title:'Reinstate User', message:'Reinstate this user? They will be able to log in and use CivicLink again.',
    confirmLabel:'Reinstate', variant:'warning',
    onConfirm: async () => {
      setUserLoading(userId);
      try {
        await axios.put(`http://localhost:5000/api/admin/users/${userId}/activate`, {}, { headers: authHeader() });
        setUsers(prev => prev.map(u => String(u._id)===String(userId) ? { ...u, status:'active' } : u));
        toast.success('User reinstated');
        addLog(`Admin reinstated user (User: ${userName})`);
      } catch { toast.error('Failed to reinstate user'); }
      finally { clearUserLoading(userId); }
    }
  }), [openModal, addLog, setUserLoading, clearUserLoading]);

  const handleDeleteUser = useCallback((userId, userName) => openModal({
    title:'Delete User', message:'Permanently delete this user? Their account will be deactivated and personal data anonymized.',
    confirmLabel:'Delete', variant:'danger',
    onConfirm: async () => {
      setUsers(prev => prev.map(u => String(u._id)===String(userId) ? { ...u, isDeleted:true, name:'Deleted User' } : u));
      try {
        await axios.delete(`http://localhost:5000/api/admin/users/${userId}`, { headers: authHeader() });
        toast.success('User deleted successfully');
        addLog(`Admin deleted user (User: ${userName})`);
      } catch (err) {
        setUsers(prev => prev.map(u => String(u._id)===String(userId) ? { ...u, isDeleted:false, name:userName } : u));
        toast.error(err.response?.data?.message || 'Failed to delete user');
      }
    }
  }), [openModal, addLog]);

  const handleDeleteIssue = useCallback((issueId, issueTitle) => openModal({
    title:'Delete Issue', message:'Permanently delete this issue? All associated data, comments, and upvotes will be removed.',
    confirmLabel:'Delete', variant:'danger',
    onConfirm: async () => {
      try {
        await axios.delete(`http://localhost:5000/api/admin/issues/${issueId}`, { headers: authHeader() });
        setIssues(prev => prev.filter(i => String(i._id) !== String(issueId)));
        toast.success('Issue deleted');
        addLog(`Admin deleted issue: "${issueTitle}"`);
      } catch { toast.error('Failed to delete issue'); }
    }
  }), [openModal, addLog]);

  const handleApproveAllPending = useCallback(() => {
    const pending = users.filter(u => u.role === 'authority' && u.status === 'pending');
    if (!pending.length) { toast('No pending authorities to approve.'); return; }
    openModal({
      title: `Approve All Pending (${pending.length})`,
      message: `Approve all ${pending.length} pending authority account(s) at once?`,
      confirmLabel: 'Approve All', variant: 'warning',
      onConfirm: async () => {
        setQuickActionLoading(p => ({ ...p, approveAll: true }));
        const pendingIds = pending.map(u => String(u._id));
        const results = await Promise.allSettled(
          pending.map(u => axios.put(`http://localhost:5000/api/admin/users/${u._id}/approve`, {}, { headers: authHeader() }))
        );
        const fulfilledIds = new Set(
          results.map((r, i) => r.status === 'fulfilled' ? pendingIds[i] : null).filter(Boolean)
        );
        const count = fulfilledIds.size;
        if (count > 0) {
          setUsers(prev => prev.map(u => fulfilledIds.has(String(u._id)) ? { ...u, status: 'active' } : u));
          setStats(prev => ({ ...prev, pendingAuthorities: prev.pendingAuthorities - count }));
        }
        toast.success(`Approved ${count} of ${pending.length} authority accounts`);
        addLog(`Admin bulk-approved ${count} pending authority account(s)`);
        setQuickActionLoading(p => ({ ...p, approveAll: false }));
      }
    });
  }, [users, openModal, addLog]);

  const handleResolveAllReported = useCallback(() => {
    const reported = issues.filter(i => i.status === 'reported');
    if (!reported.length) { toast('No reported issues to resolve.'); return; }
    openModal({
      title: `Resolve All Reported (${reported.length})`,
      message: `Mark all ${reported.length} reported issue(s) as resolved?`,
      confirmLabel: 'Resolve All', variant: 'warning',
      onConfirm: async () => {
        setQuickActionLoading(p => ({ ...p, resolveAll: true }));
        const reportedIds = reported.map(i => String(i._id));
        const results = await Promise.allSettled(
          reported.map(issue => issuesAPI.updateStatus(issue._id, { status: 'resolved' }))
        );
        const fulfilledIds = new Set(
          results.map((r, i) => r.status === 'fulfilled' ? reportedIds[i] : null).filter(Boolean)
        );
        const count = fulfilledIds.size;
        if (count > 0) {
          setIssues(prev => prev.map(i => fulfilledIds.has(String(i._id)) ? { ...i, status: 'resolved' } : i));
          setStats(prev => ({ ...prev, reportedIssues: prev.reportedIssues - count, resolvedIssues: prev.resolvedIssues + count }));
        }
        toast.success(`Resolved ${count} of ${reported.length} issues`);
        addLog(`Admin bulk-resolved ${count} reported issue(s)`);
        setQuickActionLoading(p => ({ ...p, resolveAll: false }));
      }
    });
  }, [issues, openModal, addLog]);

  const resolutionRate = stats.totalIssues ? Math.round((stats.resolvedIssues / stats.totalIssues) * 100) : 0;
  const px = isMobile ? '16px' : '32px';
  const compactTabs = width < 480;

  return (
    <div style={{ minHeight:'100vh', background:'#f9f9f8', paddingTop:88, paddingBottom:64, fontFamily:F }}>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=DM+Sans:ital,opsz,wght@0,9..40,300;0,9..40,400;0,9..40,500;0,9..40,600;0,9..40,700&display=swap');
        @keyframes ad-spin { to { transform:rotate(360deg); } }
        .ad-spin { animation: ad-spin 0.65s linear infinite; }
        .ad-btn-spin { animation: ad-spin 0.55s linear infinite; display:inline-block; }
        .ad-row:hover td { background: #fafaf8 !important; }
        .ad-row td { transition: background 0.1s; }
        @media (max-width: 639px) {
          .ad-mobile-card-table thead { display: none; }
          .ad-mobile-card-table tbody tr {
            display: block; border: 1px solid #ebe8e3 !important;
            border-radius: 10px; margin: 0 16px 10px;
            padding: 10px 0 4px; background: #fff;
          }
          .ad-mobile-card-table tbody tr:hover td { background: transparent !important; }
          .ad-mobile-card-table td {
            display: flex; align-items: center;
            justify-content: space-between; padding: 5px 14px !important;
            font-size: 12px; border: none !important;
          }
          .ad-mobile-card-table td::before {
            content: attr(data-label); font-size: 10px; font-weight: 700;
            text-transform: uppercase; letter-spacing: 0.1em; color: #c4bfb8;
            margin-right: 8px; flex-shrink: 0;
          }
          .ad-mobile-card-table td.no-label::before { content: none; }
          .ad-mobile-card-table td.no-label { justify-content: flex-end; }
        }
      `}</style>

      <ConfirmModal isOpen={modal.isOpen} onClose={closeModal} onConfirm={modal.onConfirm}
        title={modal.title} message={modal.message} confirmLabel={modal.confirmLabel} variant={modal.variant} />

      <div style={{ maxWidth:1200, margin:'0 auto', padding:`0 ${px}` }}>

        {/* ── Header ── */}
        <div style={{ display:'flex', alignItems: isMobile ? 'flex-start' : 'flex-end', justifyContent:'space-between', marginBottom: isMobile ? 24 : 36, paddingBottom: isMobile ? 20 : 26, borderBottom:'1px solid #ebe8e3', flexWrap:'wrap', gap:12 }}>
          <div>
            <p style={{ fontSize:10, fontWeight:700, letterSpacing:'0.2em', textTransform:'uppercase', color:'#c4bfb8', margin:'0 0 6px' }}>Admin</p>
            <h1 style={{ fontSize: isMobile ? 22 : 26, fontWeight:700, color:'#0f0e0d', margin:0, letterSpacing:'-0.03em', lineHeight:1.1 }}>Dashboard</h1>
          </div>
          <button
            onClick={() => fetchAllData(true)}
            style={{ display:'flex', alignItems:'center', gap:6, padding:'8px 14px', borderRadius:8, border:'1px solid #e5e0d8', background:'transparent', fontSize:12, fontWeight:600, color:'#6b6560', cursor:'pointer', transition:'all 0.15s', fontFamily:F, flexShrink:0 }}
            onMouseEnter={e=>{ e.currentTarget.style.background='#f5f2ed'; e.currentTarget.style.color='#0f0e0d'; }}
            onMouseLeave={e=>{ e.currentTarget.style.background='transparent'; e.currentTarget.style.color='#6b6560'; }}
          >
            <FiRefreshCw size={12} className={refreshing ? 'ad-spin' : ''} />
            {refreshing ? 'Refreshing…' : 'Refresh'}
          </button>
        </div>

        {/* ── Stats ── */}
        {isMobile ? (
          <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:10, marginBottom:20 }}>
            {[
              { label:'Total Users',  value:stats.totalUsers,         color:'#0f0e0d', sub:'registered' },
              { label:'Total Issues', value:stats.totalIssues,        color:'#d97706', sub:'all statuses' },
              { label:'Authorities',  value:stats.totalAuthorities,   color:'#2563eb', sub:'active' },
              { label:'Pending',      value:stats.pendingAuthorities, color: stats.pendingAuthorities > 0 ? '#dc2626' : '#22c55e', sub: stats.pendingAuthorities > 0 ? 'needs attention' : 'all clear' },
            ].map(s => <StatCard key={s.label} {...s} />)}
          </div>
        ) : isTablet ? (
          <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:0, marginBottom:28, border:'1px solid #ebe8e3', borderRadius:12, background:'#fff', overflow:'hidden' }}>
            {[
              { label:'Total Users',       value:stats.totalUsers,         color:'#0f0e0d', sub:'registered accounts' },
              { label:'Total Issues',      value:stats.totalIssues,        color:'#d97706', sub:'across all statuses' },
              { label:'Authorities',       value:stats.totalAuthorities,   color:'#2563eb', sub:'active members' },
              { label:'Pending Approvals', value:stats.pendingAuthorities, color: stats.pendingAuthorities > 0 ? '#dc2626' : '#22c55e', sub: stats.pendingAuthorities > 0 ? 'needs attention' : 'all clear' },
            ].map((s, i) => (
              <div key={s.label} style={{ padding:'20px 22px', borderRight: i%2===0 ? '1px solid #ebe8e3' : 'none', borderBottom: i<2 ? '1px solid #ebe8e3' : 'none' }}>
                <p style={{ fontSize:10, fontWeight:700, letterSpacing:'0.16em', textTransform:'uppercase', color:'#c4bfb8', margin:'0 0 6px', fontFamily:F }}>{s.label}</p>
                <p style={{ fontSize:32, fontWeight:700, color:s.color, margin:'0 0 2px', lineHeight:1, letterSpacing:'-0.03em', fontFamily:F }}>{s.value}</p>
                <p style={{ fontSize:11, color:'#c4bfb8', margin:0, fontFamily:F }}>{s.sub}</p>
              </div>
            ))}
          </div>
        ) : (
          <div style={{ display:'grid', gridTemplateColumns:'repeat(4,1fr)', marginBottom:32, border:'1px solid #ebe8e3', borderRadius:12, background:'#fff', overflow:'hidden' }}>
            {[
              { label:'Total Users',       value:stats.totalUsers,         color:'#0f0e0d', sub:'registered accounts' },
              { label:'Total Issues',      value:stats.totalIssues,        color:'#d97706', sub:'across all statuses' },
              { label:'Authorities',       value:stats.totalAuthorities,   color:'#2563eb', sub:'active members' },
              { label:'Pending Approvals', value:stats.pendingAuthorities, color: stats.pendingAuthorities > 0 ? '#dc2626' : '#22c55e', sub: stats.pendingAuthorities > 0 ? 'needs attention' : 'all clear' },
            ].map((s, i) => (
              <div key={s.label} style={{ padding:'22px 26px', borderRight: i<3 ? '1px solid #ebe8e3' : 'none' }}>
                <p style={{ fontSize:10, fontWeight:700, letterSpacing:'0.16em', textTransform:'uppercase', color:'#c4bfb8', margin:'0 0 8px', fontFamily:F }}>{s.label}</p>
                <p style={{ fontSize:38, fontWeight:700, color:s.color, margin:'0 0 4px', lineHeight:1, letterSpacing:'-0.03em', fontFamily:F }}>{s.value}</p>
                <p style={{ fontSize:11, color:'#c4bfb8', margin:0, fontFamily:F }}>{s.sub}</p>
              </div>
            ))}
          </div>
        )}

        {/* ── Quick Actions ── */}
        <div style={{ background:'#fff', border:'1px solid #ebe8e3', borderRadius:12, padding:'14px 18px', marginBottom:16, display:'flex', alignItems:'center', gap:10, flexWrap:'wrap' }}>
          <div style={{ display:'flex', alignItems:'center', gap:7, marginRight:4 }}>
            <div style={{ width:26, height:26, borderRadius:7, background:'#fef3c7', display:'flex', alignItems:'center', justifyContent:'center' }}>
              <FiZap size={13} color='#d97706' />
            </div>
            <span style={{ fontSize:12, fontWeight:700, color:'#0f0e0d', fontFamily:F, letterSpacing:'-0.01em' }}>Quick Actions</span>
          </div>
          <div style={{ height:18, width:1, background:'#e5e0d8', flexShrink:0 }} />
          <button
            onClick={handleApproveAllPending}
            disabled={quickActionLoading.approveAll}
            style={{ display:'flex', alignItems:'center', gap:6, padding:'6px 13px', borderRadius:7, fontSize:11.5, fontWeight:600, fontFamily:F, cursor: stats.pendingAuthorities > 0 ? 'pointer' : 'not-allowed', transition:'all 0.12s', border: `1px solid ${stats.pendingAuthorities > 0 ? '#d97706' : '#e5e0d8'}`, background: stats.pendingAuthorities > 0 ? '#fffbeb' : '#fafaf8', color: stats.pendingAuthorities > 0 ? '#d97706' : '#c4bfb8', opacity: quickActionLoading.approveAll ? 0.6 : 1 }}
            onMouseEnter={e=>{ if (stats.pendingAuthorities > 0 && !quickActionLoading.approveAll) { e.currentTarget.style.background='#d97706'; e.currentTarget.style.color='#fff'; } }}
            onMouseLeave={e=>{ if (stats.pendingAuthorities > 0) { e.currentTarget.style.background='#fffbeb'; e.currentTarget.style.color='#d97706'; } }}
          >
            <FiUserCheck size={12} />
            Approve All Pending Authorities
            {stats.pendingAuthorities > 0 && (
              <span style={{ background:'#d97706', color:'#fff', borderRadius:10, padding:'1px 6px', fontSize:10, fontWeight:700 }}>{stats.pendingAuthorities}</span>
            )}
          </button>
          <button
            onClick={handleResolveAllReported}
            disabled={quickActionLoading.resolveAll}
            style={{ display:'flex', alignItems:'center', gap:6, padding:'6px 13px', borderRadius:7, fontSize:11.5, fontWeight:600, fontFamily:F, cursor: stats.reportedIssues > 0 ? 'pointer' : 'not-allowed', transition:'all 0.12s', border: `1px solid ${stats.reportedIssues > 0 ? '#dc2626' : '#e5e0d8'}`, background: stats.reportedIssues > 0 ? '#fef2f2' : '#fafaf8', color: stats.reportedIssues > 0 ? '#dc2626' : '#c4bfb8', opacity: quickActionLoading.resolveAll ? 0.6 : 1 }}
            onMouseEnter={e=>{ if (stats.reportedIssues > 0 && !quickActionLoading.resolveAll) { e.currentTarget.style.background='#dc2626'; e.currentTarget.style.color='#fff'; } }}
            onMouseLeave={e=>{ if (stats.reportedIssues > 0) { e.currentTarget.style.background='#fef2f2'; e.currentTarget.style.color='#dc2626'; } }}
          >
            <FiCheckCircle size={12} />
            Resolve All Reported Issues
            {stats.reportedIssues > 0 && (
              <span style={{ background:'#dc2626', color:'#fff', borderRadius:10, padding:'1px 6px', fontSize:10, fontWeight:700 }}>{stats.reportedIssues}</span>
            )}
          </button>
        </div>

        {/* ── Tabs ── */}
        <div style={{ display:'flex', gap:3, padding:'5px', background:'#fff', border:'1px solid #ebe8e3', borderRadius:10, width:'fit-content', marginBottom:20, maxWidth:'100%' }}>
          <TabLink to="/admin"          active={activeTab==='overview'} icon={FiBarChart2} label="Overview" compact={compactTabs} />
          <TabLink to="/admin/users"    active={activeTab==='users'}    icon={FiUsers}    label="Users"    badge={stats.pendingAuthorities} compact={compactTabs} />
          <TabLink to="/admin/issues"   active={activeTab==='issues'}   icon={FiMap}      label="Issues"   compact={compactTabs} />
          <TabLink to="/admin/logs"     active={activeTab==='logs'}     icon={FiList}     label="Logs"     badge={logs.length}   compact={compactTabs} />
          <TabLink to="/admin/settings" active={activeTab==='settings'} icon={FiSettings} label="Settings" compact={compactTabs} />
        </div>

        {/* ══════════════ OVERVIEW TAB ══════════════ */}
        {activeTab === 'overview' && (
          <div style={{ display:'flex', flexDirection:'column', gap:12 }}>

            {/* Existing stat cards */}
            <div style={{ display:'grid', gridTemplateColumns: isMobile ? '1fr' : isTablet ? '1fr 1fr' : '1fr 1fr 1fr', gap:12 }}>
              <Card>
                <CardHeader title="Issue Statistics" action={<span style={{ fontSize:11, color:'#c4bfb8', fontFamily:F }}>{resolutionRate}% resolved</span>} />
                <div style={{ padding:'16px 18px', display:'flex', flexDirection:'column', gap:12 }}>
                  {[
                    { label:'Reported', value:stats.reportedIssues, color:'#dc2626' },
                    { label:'Resolved', value:stats.resolvedIssues, color:'#16a34a' },
                    { label:'Total',    value:stats.totalIssues,    color:'#0f0e0d' },
                  ].map(row => (
                    <div key={row.label} style={{ display:'flex', justifyContent:'space-between', alignItems:'center' }}>
                      <span style={{ fontSize:12.5, color:'#9ca3af', fontFamily:F }}>{row.label}</span>
                      <span style={{ fontSize:13, fontWeight:700, color:row.color, fontFamily:F }}>{row.value}</span>
                    </div>
                  ))}
                  <div style={{ height:3, background:'#f5f2ed', borderRadius:2, overflow:'hidden', marginTop:4 }}>
                    <div style={{ height:'100%', background:'#22c55e', borderRadius:2, width:`${resolutionRate}%`, transition:'width 0.5s' }} />
                  </div>
                </div>
              </Card>

              <Card>
                <CardHeader title="User Breakdown" />
                <div style={{ padding:'16px 18px', display:'flex', flexDirection:'column', gap:12 }}>
                  {[
                    { label:'Citizens',    value:stats.citizens,         color:'#2563eb' },
                    { label:'Authorities', value:stats.totalAuthorities, color:'#16a34a' },
                    { label:'Admins',      value:stats.admins,           color:'#7c3aed' },
                  ].map(row => (
                    <div key={row.label} style={{ display:'flex', justifyContent:'space-between', alignItems:'center' }}>
                      <span style={{ fontSize:12.5, color:'#9ca3af', fontFamily:F }}>{row.label}</span>
                      <span style={{ fontSize:13, fontWeight:700, color:row.color, fontFamily:F }}>{row.value}</span>
                    </div>
                  ))}
                </div>
              </Card>

              <Card style={ isTablet ? { gridColumn:'1 / -1' } : {} }>
                <CardHeader title="Pending Actions" />
                <div style={{ padding:'16px 18px', display:'flex', flexDirection:'column', gap:12 }}>
                  {[
                    { label:'Authority Approvals', value:stats.pendingAuthorities, color: stats.pendingAuthorities > 0 ? '#d97706' : '#c4bfb8' },
                    { label:'Reported Issues',     value:stats.reportedIssues,     color: stats.reportedIssues > 0 ? '#dc2626' : '#c4bfb8' },
                  ].map(row => (
                    <div key={row.label} style={{ display:'flex', justifyContent:'space-between', alignItems:'center' }}>
                      <span style={{ fontSize:12.5, color:'#9ca3af', fontFamily:F }}>{row.label}</span>
                      <span style={{ fontSize:13, fontWeight:700, color:row.color, fontFamily:F }}>{row.value}</span>
                    </div>
                  ))}
                </div>
              </Card>
            </div>

            {/* ══════ ★ ANALYTICS CHARTS — inserted here ══════ */}
            <IssuesOverTime />
            <div style={{ display:'grid', gridTemplateColumns: isMobile ? '1fr' : '1fr 1fr', gap:12 }}>
              <IssuesByCategory />
              <IssuesByStatus />
            </div>

            {/* Recent Users */}
            <Card>
              <CardHeader
                title="Recent Users"
                action={<Link to="/admin/users" style={{ fontSize:11.5, fontWeight:600, color:'#9ca3af', textDecoration:'none', fontFamily:F }} onMouseEnter={e=>{e.currentTarget.style.color='#0f0e0d';}} onMouseLeave={e=>{e.currentTarget.style.color='#9ca3af';}}>View all →</Link>}
              />
              {loading ? (
                <TableSpinner />
              ) : users.length === 0 ? (
                <EmptyState icon={FiUsers} title="No users yet" subtitle="Users will appear here once they register." />
              ) : isMobile ? (
                <div style={{ padding:'10px 0 6px' }}>
                  {users.slice(0,5).map(u => (
                    <div key={u._id} style={{ display:'flex', alignItems:'center', gap:10, padding:'10px 16px', borderBottom:'1px solid #f9f8f6' }}>
                      <div style={{ width:32, height:32, borderRadius:'50%', background:'#f5f2ed', display:'flex', alignItems:'center', justifyContent:'center', flexShrink:0 }}>
                        <span style={{ fontSize:13, fontWeight:700, color:'#6b6560', fontFamily:F }}>{u.name?.[0]?.toUpperCase()}</span>
                      </div>
                      <div style={{ flex:1, minWidth:0 }}>
                        <p style={{ fontSize:12.5, fontWeight:600, color:'#0f0e0d', margin:'0 0 2px', fontFamily:F, overflow:'hidden', textOverflow:'ellipsis', whiteSpace:'nowrap' }}>{u.name}</p>
                        <p style={{ fontSize:11, color:'#9ca3af', margin:0, fontFamily:F, overflow:'hidden', textOverflow:'ellipsis', whiteSpace:'nowrap' }}>{u.email}</p>
                      </div>
                      <RoleBadge role={u.role} />
                    </div>
                  ))}
                </div>
              ) : (
                <div style={{ overflowX:'auto' }}>
                  <table style={{ width:'100%', borderCollapse:'collapse' }}>
                    <thead><tr style={{ borderBottom:'1px solid #f5f2ed' }}>{['Name','Email','Role','Joined'].map(h=><Th key={h}>{h}</Th>)}</tr></thead>
                    <tbody>
                      {users.slice(0,5).map((u,i) => (
                        <tr key={u._id} className="ad-row" style={{ borderBottom: i<4 ? '1px solid #f9f8f6' : 'none' }}>
                          <Td><span style={{ fontSize:12.5, fontWeight:600, color:'#0f0e0d', fontFamily:F }}>{u.name}</span></Td>
                          <Td><span style={{ fontSize:11.5, color:'#9ca3af', fontFamily:F }}>{u.email}</span></Td>
                          <Td><RoleBadge role={u.role} /></Td>
                          <Td><span style={{ fontSize:11, color:'#c4bfb8', fontFamily:F }}>{new Date(u.createdAt).toLocaleDateString('en-IN',{day:'numeric',month:'short',year:'2-digit'})}</span></Td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </Card>
          </div>
        )}

        {/* ══════════════ USERS TAB ══════════════ */}
        {activeTab === 'users' && (
          <Card>
            <CardHeader
              title={`All Users · ${filteredUsers.length}${filteredUsers.length !== users.length ? ` of ${users.length}` : ''}`}
              action={<Link to="/admin" style={{ display:'flex', alignItems:'center', gap:4, fontSize:11.5, fontWeight:600, color:'#9ca3af', textDecoration:'none', fontFamily:F }} onMouseEnter={e=>{e.currentTarget.style.color='#0f0e0d';}} onMouseLeave={e=>{e.currentTarget.style.color='#9ca3af';}}><FiArrowLeft size={11}/>Overview</Link>}
            />
            <SearchFilterBar
              searchValue={userSearch}
              onSearchChange={setUserSearch}
              isMobile={isMobile}
              filters={{
                placeholder: 'Search by name or email…',
                dropdowns: [{
                  key: 'role', value: userRoleFilter,
                  options: [
                    { value: '',          label: 'All Roles'  },
                    { value: 'admin',     label: 'Admin'      },
                    { value: 'authority', label: 'Authority'  },
                    { value: 'citizen',   label: 'Citizen'    },
                  ]
                }]
              }}
              onFilterChange={(key, val) => { if (key === 'role') setUserRoleFilter(val); }}
            />
            {loading ? (
              <TableSpinner />
            ) : pagedUsers.length === 0 ? (
              <EmptyState
                icon={FiUsers}
                title={userSearch || userRoleFilter ? 'No users found' : 'No users yet'}
                subtitle={userSearch || userRoleFilter ? 'Try adjusting your search or filters.' : 'Users will appear here once they register.'}
              />
            ) : isMobile ? (
              <div style={{ padding:'10px 0 6px' }}>
                {pagedUsers.map(u => (
                  <div key={u._id} style={{ padding:'12px 16px', borderBottom:'1px solid #f9f8f6' }}>
                    <div style={{ display:'flex', alignItems:'flex-start', justifyContent:'space-between', gap:10, marginBottom:8 }}>
                      <div style={{ flex:1, minWidth:0 }}>
                        <p style={{ fontSize:13, fontWeight:700, color:'#0f0e0d', margin:'0 0 2px', fontFamily:F }}>{u.name}</p>
                        <p style={{ fontSize:11.5, color:'#9ca3af', margin:'0 0 6px', fontFamily:F, overflow:'hidden', textOverflow:'ellipsis', whiteSpace:'nowrap' }}>{u.email}</p>
                        <div style={{ display:'flex', gap:6, flexWrap:'wrap' }}>
                          <RoleBadge role={u.role} /><UserStatusBadge user={u} />
                        </div>
                      </div>
                      <div style={{ display:'flex', gap:5, flexShrink:0 }}>
                        {u.role==='authority'&&u.status==='pending'&&(<>
                          <ActionBtn onClick={()=>handleApproveAuthority(u._id,u.name)} title="Approve" color="green"><FiUserCheck size={12}/></ActionBtn>
                          <ActionBtn onClick={()=>handleRejectAuthority(u._id,u.name)}  title="Reject"  color="red"  ><FiUserX    size={12}/></ActionBtn>
                        </>)}
                        {u.role!=='admin'&&!u.isDeleted&&(
                          userActionLoading[u._id]
                            ? <ActionBtn disabled color="amber" title="Loading…"><span style={{ width:11, height:11, border:'1.5px solid currentColor', borderTopColor:'transparent', borderRadius:'50%', display:'inline-block', animation:'ad-spin 0.55s linear infinite' }} /></ActionBtn>
                            : u.status==='suspended'
                              ? <ActionBtn onClick={()=>handleReinstateUser(u._id,u.name)} title="Reinstate" color="green"><FiUnlock size={12}/></ActionBtn>
                              : <ActionBtn onClick={()=>handleSuspendUser(u._id,u.name)}   title="Suspend"   color="amber"><FiUserX  size={12}/></ActionBtn>
                        )}
                        {u.role!=='admin'&&!u.isDeleted&&<ActionBtn onClick={()=>handleDeleteUser(u._id,u.name)} title="Delete" color="red"><FiTrash2 size={12}/></ActionBtn>}
                      </div>
                    </div>
                    <div style={{ display:'flex', gap:16, flexWrap:'wrap' }}>
                      {u.phone && <span style={{ fontSize:11, color:'#c4bfb8', fontFamily:F }}>{u.phone}</span>}
                      <span style={{ fontSize:11, color:'#c4bfb8', fontFamily:F }}>Joined {new Date(u.createdAt).toLocaleDateString('en-IN',{day:'numeric',month:'short',year:'2-digit'})}</span>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div style={{ overflowX:'auto' }}>
                <table style={{ width:'100%', borderCollapse:'collapse' }}>
                  <thead><tr style={{ borderBottom:'1px solid #f5f2ed' }}>{['Name','Email','Role','Phone','Joined','Status','Actions'].map(h=><Th key={h}>{h}</Th>)}</tr></thead>
                  <tbody>
                    {pagedUsers.map((u,i) => (
                      <tr key={u._id} className="ad-row" style={{ borderBottom: i<pagedUsers.length-1 ? '1px solid #f9f8f6' : 'none' }}>
                        <Td><span style={{ fontSize:12.5, fontWeight:600, color: u.isDeleted?'#a8a29e':'#0f0e0d', fontFamily:F }}>{u.name}</span></Td>
                        <Td><span style={{ fontSize:11.5, color:'#9ca3af', fontFamily:F }}>{u.email}</span></Td>
                        <Td><RoleBadge role={u.role} /></Td>
                        <Td><span style={{ fontSize:11.5, color:'#9ca3af', fontFamily:F }}>{u.phone||'—'}</span></Td>
                        <Td><span style={{ fontSize:11, color:'#c4bfb8', fontFamily:F }}>{new Date(u.createdAt).toLocaleDateString('en-IN',{day:'numeric',month:'short',year:'2-digit'})}</span></Td>
                        <Td><UserStatusBadge user={u} /></Td>
                        <Td>
                          <div style={{ display:'flex', alignItems:'center', gap:5 }}>
                            {u.role==='authority'&&u.status==='pending'&&(<>
                              <ActionBtn onClick={()=>handleApproveAuthority(u._id,u.name)} title="Approve" color="green"><FiUserCheck size={12}/></ActionBtn>
                              <ActionBtn onClick={()=>handleRejectAuthority(u._id,u.name)}  title="Reject"  color="red"  ><FiUserX    size={12}/></ActionBtn>
                            </>)}
                            {u.role!=='admin'&&!u.isDeleted&&(
                              userActionLoading[u._id]
                                ? <ActionBtn disabled color="amber" title="Loading…"><span style={{ width:11, height:11, border:'1.5px solid currentColor', borderTopColor:'transparent', borderRadius:'50%', display:'inline-block', animation:'ad-spin 0.55s linear infinite' }} /></ActionBtn>
                                : u.status==='suspended'
                                  ? <ActionBtn onClick={()=>handleReinstateUser(u._id,u.name)} title="Reinstate" color="green"><FiUnlock size={12}/></ActionBtn>
                                  : <ActionBtn onClick={()=>handleSuspendUser(u._id,u.name)}   title="Suspend"   color="amber"><FiUserX  size={12}/></ActionBtn>
                            )}
                            {u.role!=='admin'&&!u.isDeleted&&<ActionBtn onClick={()=>handleDeleteUser(u._id,u.name)}  title="Delete"  color="red"  ><FiTrash2 size={12}/></ActionBtn>}
                          </div>
                        </Td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
            <Pagination
              page={userPage} totalPages={userTotalPages}
              onPrev={()=>setUserPage(p=>Math.max(1,p-1))}
              onNext={()=>setUserPage(p=>Math.min(userTotalPages,p+1))}
              totalItems={filteredUsers.length} label="users"
            />
          </Card>
        )}

        {/* ══════════════ ISSUES TAB ══════════════ */}
        {activeTab === 'issues' && (
          <Card>
            <CardHeader
              title={`All Issues · ${filteredIssues.length}${filteredIssues.length !== issues.length ? ` of ${issues.length}` : ''}`}
              action={<Link to="/admin" style={{ display:'flex', alignItems:'center', gap:4, fontSize:11.5, fontWeight:600, color:'#9ca3af', textDecoration:'none', fontFamily:F }} onMouseEnter={e=>{e.currentTarget.style.color='#0f0e0d';}} onMouseLeave={e=>{e.currentTarget.style.color='#9ca3af';}}><FiArrowLeft size={11}/>Overview</Link>}
            />
            <div style={{ display:'flex', gap:8, padding:'12px 18px', borderBottom:'1px solid #f5f2ed', flexWrap: isMobile ? 'wrap' : 'nowrap', alignItems:'center' }}>
              <div style={{ position:'relative', flex:1, minWidth: isMobile ? '100%' : 180 }}>
                <FiSearch size={12} style={{ position:'absolute', left:10, top:'50%', transform:'translateY(-50%)', color:'#c4bfb8', pointerEvents:'none' }} />
                <input
                  type="text" value={issueSearch}
                  onChange={e=>setIssueSearch(e.target.value)}
                  placeholder="Search by title…"
                  style={{ width:'100%', paddingLeft:30, paddingRight:10, height:32, borderRadius:7, border:'1px solid #e5e0d8', background:'#fafaf8', fontSize:12, color:'#0f0e0d', fontFamily:F, outline:'none', boxSizing:'border-box' }}
                  onFocus={e=>{ e.currentTarget.style.borderColor='#0f0e0d'; e.currentTarget.style.background='#fff'; }}
                  onBlur={e=>{ e.currentTarget.style.borderColor='#e5e0d8'; e.currentTarget.style.background='#fafaf8'; }}
                />
              </div>
              <div style={{ position:'relative', flexShrink:0 }}>
                <select value={issueStatusFilter} onChange={e=>setIssueStatusFilter(e.target.value)}
                  style={{ appearance:'none', WebkitAppearance:'none', padding:'0 28px 0 10px', height:32, borderRadius:7, border:'1px solid #e5e0d8', background:'#fafaf8', fontSize:11.5, color: issueStatusFilter ? '#0f0e0d' : '#9ca3af', fontFamily:F, cursor:'pointer', outline:'none', fontWeight: issueStatusFilter ? 600 : 400 }}>
                  <option value="">All Statuses</option>
                  <option value="reported">Reported</option>
                  <option value="in-progress">In Progress</option>
                  <option value="resolved">Resolved</option>
                  <option value="closed">Closed</option>
                </select>
                <FiChevronDown size={11} style={{ position:'absolute', right:8, top:'50%', transform:'translateY(-50%)', color:'#9ca3af', pointerEvents:'none' }} />
              </div>
              <div style={{ position:'relative', flexShrink:0 }}>
                <select value={issueSort} onChange={e=>setIssueSort(e.target.value)}
                  style={{ appearance:'none', WebkitAppearance:'none', padding:'0 28px 0 10px', height:32, borderRadius:7, border:'1px solid #e5e0d8', background:'#fafaf8', fontSize:11.5, color:'#0f0e0d', fontFamily:F, cursor:'pointer', outline:'none', fontWeight:600 }}>
                  <option value="newest">Newest</option>
                  <option value="upvotes">Most Upvoted</option>
                </select>
                <FiChevronDown size={11} style={{ position:'absolute', right:8, top:'50%', transform:'translateY(-50%)', color:'#9ca3af', pointerEvents:'none' }} />
              </div>
            </div>
            {loading ? (
              <TableSpinner />
            ) : pagedIssues.length === 0 ? (
              <EmptyState
                icon={FiMap}
                title={issueSearch || issueStatusFilter ? 'No issues found' : 'No issues yet'}
                subtitle={issueSearch || issueStatusFilter ? 'Try adjusting your search or filters.' : 'Issues reported by citizens will appear here.'}
              />
            ) : isMobile ? (
              <div style={{ padding:'10px 0 6px' }}>
                {pagedIssues.map(issue => (
                  <div key={issue._id} style={{ padding:'12px 16px', borderBottom:'1px solid #f9f8f6' }}>
                    <div style={{ display:'flex', alignItems:'flex-start', justifyContent:'space-between', gap:10, marginBottom:6 }}>
                      <div style={{ flex:1, minWidth:0 }}>
                        <p style={{ fontSize:13, fontWeight:700, color:'#0f0e0d', margin:'0 0 3px', fontFamily:F, overflow:'hidden', textOverflow:'ellipsis', whiteSpace:'nowrap' }}>{issue.title}</p>
                        <p style={{ fontSize:11, color:'#c4bfb8', margin:'0 0 7px', fontFamily:F, overflow:'hidden', textOverflow:'ellipsis', whiteSpace:'nowrap' }}>{issue.description?.substring(0,55)}…</p>
                        <div style={{ display:'flex', gap:6, flexWrap:'wrap' }}>
                          <StatusBadge status={issue.status} />
                          <span style={{ fontSize:11, color:'#9ca3af', textTransform:'capitalize', fontFamily:F }}>{issue.category}</span>
                        </div>
                      </div>
                      <div style={{ display:'flex', gap:5, flexShrink:0 }}>
                        <ActionLink to={`/issue/${issue._id}`} title="View" color="blue"><FiEye size={12}/></ActionLink>
                        <ActionBtn onClick={()=>handleDeleteIssue(issue._id,issue.title)} title="Delete" color="red"><FiTrash2 size={12}/></ActionBtn>
                      </div>
                    </div>
                    <div style={{ display:'flex', gap:14, flexWrap:'wrap' }}>
                      <span style={{ fontSize:11, color:'#c4bfb8', fontFamily:F }}>By {issue.createdBy?.name||'Anonymous'}</span>
                      <span style={{ fontSize:11, color:'#c4bfb8', fontFamily:F }}>{new Date(issue.createdAt).toLocaleDateString('en-IN',{day:'numeric',month:'short',year:'2-digit'})}</span>
                      <span style={{ fontSize:11, color:'#c4bfb8', fontFamily:F }}>↑ {issue.upvoteCount||0}</span>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div style={{ overflowX:'auto' }}>
                <table style={{ width:'100%', borderCollapse:'collapse' }}>
                  <thead><tr style={{ borderBottom:'1px solid #f5f2ed' }}>{['Title','Category','Status','Reported By','Date','Upvotes','Actions'].map(h=><Th key={h}>{h}</Th>)}</tr></thead>
                  <tbody>
                    {pagedIssues.map((issue,i) => (
                      <tr key={issue._id} className="ad-row" style={{ borderBottom: i<pagedIssues.length-1 ? '1px solid #f9f8f6' : 'none' }}>
                        <Td style={{ maxWidth:200 }}>
                          <p style={{ fontSize:12.5, fontWeight:600, color:'#0f0e0d', margin:'0 0 2px', overflow:'hidden', textOverflow:'ellipsis', whiteSpace:'nowrap', fontFamily:F }}>{issue.title}</p>
                          <p style={{ fontSize:11, color:'#c4bfb8', margin:0, overflow:'hidden', textOverflow:'ellipsis', whiteSpace:'nowrap', fontFamily:F }}>{issue.description?.substring(0,45)}…</p>
                        </Td>
                        <Td><span style={{ fontSize:12, color:'#6b6560', textTransform:'capitalize', fontFamily:F }}>{issue.category}</span></Td>
                        <Td><StatusBadge status={issue.status} /></Td>
                        <Td><span style={{ fontSize:11.5, color:'#6b6560', fontFamily:F }}>{issue.createdBy?.name||'Anonymous'}</span></Td>
                        <Td><span style={{ fontSize:11, color:'#c4bfb8', fontFamily:F }}>{new Date(issue.createdAt).toLocaleDateString('en-IN',{day:'numeric',month:'short',year:'2-digit'})}</span></Td>
                        <Td><span style={{ fontSize:12, color:'#9ca3af', fontWeight:500, fontFamily:F }}>{issue.upvoteCount||0}</span></Td>
                        <Td>
                          <div style={{ display:'flex', gap:5 }}>
                            <ActionLink to={`/issue/${issue._id}`} title="View" color="blue"><FiEye size={12}/></ActionLink>
                            <ActionBtn onClick={()=>handleDeleteIssue(issue._id,issue.title)} title="Delete" color="red"><FiTrash2 size={12}/></ActionBtn>
                          </div>
                        </Td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
            <Pagination
              page={issuePage} totalPages={issueTotalPages}
              onPrev={()=>setIssuePage(p=>Math.max(1,p-1))}
              onNext={()=>setIssuePage(p=>Math.min(issueTotalPages,p+1))}
              totalItems={filteredIssues.length} label="issues"
            />
          </Card>
        )}

        {/* ══════════════ LOGS TAB ══════════════ */}
        {activeTab === 'logs' && (
          <Card>
            <CardHeader
              title={`Activity Log · ${logs.length}`}
              action={logs.length > 0 ? (
                <button
                  onClick={() => setLogs([])}
                  style={{ fontSize:11.5, fontWeight:600, color:'#dc2626', background:'none', border:'none', cursor:'pointer', fontFamily:F, padding:'2px 8px', borderRadius:5 }}
                  onMouseEnter={e=>{ e.currentTarget.style.background='#fef2f2'; }}
                  onMouseLeave={e=>{ e.currentTarget.style.background='none'; }}
                >
                  Clear All
                </button>
              ) : null}
            />
            {logs.length === 0 ? (
              <EmptyState
                icon={FiActivity}
                title="No activity yet"
                subtitle="Actions like approvals, suspensions, and deletions will be logged here."
              />
            ) : (
              <div>
                {logs.map((log, i) => (
                  <div key={log.id} style={{ display:'flex', alignItems:'flex-start', gap:12, padding:'12px 18px', borderBottom: i < logs.length-1 ? '1px solid #f9f8f6' : 'none' }}>
                    <div style={{ width:7, height:7, borderRadius:'50%', background:'#22c55e', flexShrink:0, marginTop:5 }} />
                    <div style={{ flex:1 }}>
                      <p style={{ fontSize:12.5, color:'#0f0e0d', margin:'0 0 2px', fontFamily:F, fontWeight:500 }}>{log.message}</p>
                      <p style={{ fontSize:11, color:'#c4bfb8', margin:0, fontFamily:F }}>
                        {log.time.toLocaleString('en-IN', { day:'numeric', month:'short', year:'2-digit', hour:'2-digit', minute:'2-digit' })}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </Card>
        )}

        {/* ══════════════ SETTINGS TAB ══════════════ */}
        {activeTab === 'settings' && (
          <div style={{ display:'flex', flexDirection:'column', gap:12 }}>
            <Card>
              <CardHeader title="Issue Categories" action={<Link to="/admin" style={{ display:'flex', alignItems:'center', gap:4, fontSize:11.5, fontWeight:600, color:'#9ca3af', textDecoration:'none', fontFamily:F }} onMouseEnter={e=>{e.currentTarget.style.color='#0f0e0d';}} onMouseLeave={e=>{e.currentTarget.style.color='#9ca3af';}}><FiArrowLeft size={11}/>Overview</Link>} />
              <div style={{ padding:'16px 18px' }}>
                <div style={{ display:'grid', gridTemplateColumns: isMobile ? '1fr 1fr' : 'repeat(3,1fr)', gap:8, marginBottom:14 }}>
                  {['pothole','garbage','streetlight','waterlogging','encroachment','other'].map(cat => (
                    <div key={cat} style={{ display:'flex', alignItems:'center', justifyContent:'space-between', padding:'8px 12px', background:'#fafaf8', border:'1px solid #ebe8e3', borderRadius:8 }}>
                      <span style={{ fontSize:12.5, color:'#6b6560', textTransform:'capitalize', fontFamily:F }}>{cat}</span>
                      <button style={{ fontSize:11, color:'#dc2626', background:'none', border:'none', cursor:'pointer', fontWeight:600, fontFamily:F }}
                        onMouseEnter={e=>{e.currentTarget.style.color='#991b1b';}} onMouseLeave={e=>{e.currentTarget.style.color='#dc2626';}}>Delete</button>
                    </div>
                  ))}
                </div>
                <button style={{ fontSize:12.5, color:'#2563eb', background:'none', border:'none', cursor:'pointer', fontWeight:600, fontFamily:F }}
                  onMouseEnter={e=>{e.currentTarget.style.color='#1d4ed8';}} onMouseLeave={e=>{e.currentTarget.style.color='#2563eb';}}>+ Add Category</button>
              </div>
            </Card>

            <Card>
              <CardHeader title="Status Workflow" />
              <div style={{ padding:'16px 18px', display:'flex', alignItems:'center', gap:8, flexWrap:'wrap' }}>
                {[
                  { label:'Reported',    ...badge.status.reported },
                  { label:'In Progress', ...badge.status['in-progress'] },
                  { label:'Resolved',    ...badge.status.resolved },
                ].map((s, i, arr) => (
                  <React.Fragment key={s.label}>
                    <span style={{ display:'inline-flex', alignItems:'center', gap:5, padding:'4px 10px', borderRadius:20, background:s.bg, color:s.color, fontSize:11.5, fontWeight:600, fontFamily:F }}>
                      <span style={{ width:5, height:5, borderRadius:'50%', background:s.dot }} />{s.label}
                    </span>
                    {i < arr.length-1 && <span style={{ color:'#c4bfb8', fontSize:14 }}>→</span>}
                  </React.Fragment>
                ))}
              </div>
            </Card>

            <Card>
              <CardHeader title="Default Map Settings" />
              <div style={{ padding:'16px 18px' }}>
                <div style={{ display:'grid', gridTemplateColumns: isMobile ? '1fr' : '1fr 1fr', gap:14, marginBottom:16 }}>
                  {[{ label:'Default Latitude', value:'12.9716' },{ label:'Default Longitude', value:'77.5946' }].map(f => (
                    <div key={f.label}>
                      <label style={{ display:'block', fontSize:10, fontWeight:700, letterSpacing:'0.14em', textTransform:'uppercase', color:'#c4bfb8', marginBottom:6, fontFamily:F }}>{f.label}</label>
                      <input type="text" defaultValue={f.value} readOnly style={{ width:'100%', padding:'9px 12px', background:'#fafaf8', border:'1px solid #e5e0d8', borderRadius:8, fontSize:13, color:'#6b6560', fontFamily:'monospace', outline:'none', boxSizing:'border-box' }} />
                    </div>
                  ))}
                </div>
                <button style={{ padding:'8px 18px', background:'#0f0e0d', color:'#fff', border:'none', borderRadius:8, fontSize:12.5, fontWeight:600, cursor:'pointer', fontFamily:F, transition:'background 0.15s' }}
                  onMouseEnter={e=>{e.currentTarget.style.background='#2d2926';}} onMouseLeave={e=>{e.currentTarget.style.background='#0f0e0d';}}>
                  Save Settings
                </button>
              </div>
            </Card>
          </div>
        )}

      </div>
    </div>
  );
};

export default AdminDashboard;