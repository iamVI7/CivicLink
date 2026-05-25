// frontend/src/pages/IssueDetails.jsx
import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { issuesAPI } from '../services/api';
import toast from 'react-hot-toast';
import {
  FiCalendar, FiUser, FiArrowUp, FiArrowLeft,
  FiMapPin, FiCopy, FiExternalLink, FiX,
  FiArrowRight, FiChevronDown,
} from 'react-icons/fi';
import { MapContainer, TileLayer, Marker } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import ShareIssueButton from '../components/Layout/ShareIssueButton';
import CommentSection from '../components/Layout/comments/CommentSection';
// ✅ Import shared bounds constant — same source as MapView
import { PRAYAGRAJ_BOUNDS } from '../utils/location';

/* ─────────────────────────────────────────────
   CONSTANTS
───────────────────────────────────────────── */

// ✅ Padded by 0.05° on each side — identical to MapView
const PRAYAGRAJ_MAX_BOUNDS = [
  [PRAYAGRAJ_BOUNDS.minLat - 0.05, PRAYAGRAJ_BOUNDS.minLng - 0.05],
  [PRAYAGRAJ_BOUNDS.maxLat + 0.05, PRAYAGRAJ_BOUNDS.maxLng + 0.05],
];

const categoryConfig = {
  pothole:      { dot: 'bg-red-500',    badge: 'bg-red-50 text-red-600',       pin: '#ef4444' },
  garbage:      { dot: 'bg-green-500',  badge: 'bg-green-50 text-green-700',   pin: '#22c55e' },
  streetlight:  { dot: 'bg-amber-500',  badge: 'bg-amber-50 text-amber-600',   pin: '#f59e0b' },
  waterlogging: { dot: 'bg-blue-500',   badge: 'bg-blue-50 text-blue-600',     pin: '#3b82f6' },
  encroachment: { dot: 'bg-purple-500', badge: 'bg-purple-50 text-purple-600', pin: '#a855f7' },
  other:        { dot: 'bg-slate-400',  badge: 'bg-slate-50 text-slate-500',   pin: '#64748b' },
};

const statusConfig = {
  reported:      { dot: 'bg-red-500',    badge: 'bg-red-50 text-red-600',       label: 'Reported'    },
  'in-progress': { dot: 'bg-amber-500',  badge: 'bg-amber-50 text-amber-600',   label: 'In Progress' },
  resolved:      { dot: 'bg-green-500',  badge: 'bg-green-50 text-green-700',   label: 'Resolved'    },
  closed:        { dot: 'bg-slate-400',  badge: 'bg-slate-50 text-slate-500',   label: 'Closed'      },
};

/* ─────────────────────────────────────────────
   MAP UTILITIES
───────────────────────────────────────────── */

const createPinIcon = (color = '#3b82f6') => new L.DivIcon({
  className: '',
  html: `
    <div style="position:relative;width:32px;height:40px;">
      <div style="position:absolute;top:0;left:50%;transform:translateX(-50%) rotate(-45deg);width:28px;height:28px;border-radius:50% 50% 50% 0;background:${color};box-shadow:0 4px 12px ${color}55;"></div>
      <div style="position:absolute;top:4px;left:50%;transform:translateX(-50%);width:20px;height:20px;border-radius:50%;background:white;display:flex;align-items:center;justify-content:center;font-size:10px;">📍</div>
      <div style="position:absolute;bottom:0;left:50%;transform:translateX(-50%);width:6px;height:3px;background:rgba(0,0,0,0.1);border-radius:50%;filter:blur(1px);"></div>
    </div>`,
  iconSize: [32, 40],
  iconAnchor: [16, 40],
  popupAnchor: [0, -42],
});

const formatCoords = (lat, lng) => {
  const latDir = lat >= 0 ? 'N' : 'S';
  const lngDir = lng >= 0 ? 'E' : 'W';
  return {
    lat: `${Math.abs(lat).toFixed(6)}° ${latDir}`,
    lng: `${Math.abs(lng).toFixed(6)}° ${lngDir}`,
    full: `${Math.abs(lat).toFixed(6)}° ${latDir}, ${Math.abs(lng).toFixed(6)}° ${lngDir}`,
  };
};

/* ─────────────────────────────────────────────
   SKELETON
───────────────────────────────────────────── */

const Skeleton = () => (
  <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 pt-24 pb-12">
    <style>{`@keyframes id-pulse{0%,100%{opacity:1}50%{opacity:0.4}}`}</style>
    <div style={{ animation: 'id-pulse 1.5s ease-in-out infinite' }}>
      <div className="w-16 h-3 bg-stone-200 rounded mb-8" />
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <div className="lg:col-span-2 flex flex-col gap-3">
          <div className="bg-white rounded-xl border border-stone-100 p-6">
            <div className="w-3/5 h-5 bg-stone-100 rounded mb-3" />
            <div className="w-full h-3 bg-stone-50 rounded mb-2" />
            <div className="w-4/5 h-3 bg-stone-50 rounded" />
          </div>
        </div>
        <div className="flex flex-col gap-3">
          <div className="bg-white rounded-xl border border-stone-100 h-56" />
          <div className="bg-white rounded-xl border border-stone-100 h-40" />
        </div>
      </div>
    </div>
  </div>
);

/* ─────────────────────────────────────────────
   MAIN COMPONENT
───────────────────────────────────────────── */

const IssueDetails = () => {
  const { id }     = useParams();
  const navigate   = useNavigate();
  const { user, isAuthenticated, isAuthority, loading: authLoading } = useAuth();

  const [issue,           setIssue]           = useState(null);
  const [statusHistory,   setStatusHistory]   = useState([]);
  const [loading,         setLoading]         = useState(true);
  const [upvoting,        setUpvoting]        = useState(false);
  const [hasUpvoted,      setHasUpvoted]      = useState(false);
  const [showStatusModal, setShowStatusModal] = useState(false);
  const [newStatus,       setNewStatus]       = useState('');
  const [statusComment,   setStatusComment]   = useState('');
  const [updatingStatus,  setUpdatingStatus]  = useState(false);
  const [activePhoto,     setActivePhoto]     = useState(0);
  const [coordsCopied,    setCoordsCopied]    = useState(false);

  const fetchIssueDetails = async () => {
    try {
      const response = await issuesAPI.getById(id);
      setIssue(response.data.issue);
      setStatusHistory(response.data.statusHistory || []);
      if (user) {
        setHasUpvoted(response.data.issue.upvotes?.some(u => String(u._id || u) === String(user._id)) ?? false);
      }
    } catch (err) {
      console.error(err);
      if (err?.response?.status === 404) {
        toast.error('Issue not found');
        navigate('/map');
      } else if (err?.response?.status !== 401) {
        toast.error('Failed to load issue details');
        navigate('/map');
      } else {
        toast.error('Failed to load issue details');
      }
    } finally { setLoading(false); }
  };

  useEffect(() => {
    if (!authLoading) {
      fetchIssueDetails();
    }
  }, [id, authLoading]);

  const handleUpvote = async () => {
    if (!isAuthenticated) { toast.error('Please login to upvote'); navigate('/login'); return; }
    setUpvoting(true);
    try {
      const response = await issuesAPI.upvote(id);
      setIssue(prev => ({ ...prev, upvoteCount: response.data.upvoteCount }));
      setHasUpvoted(response.data.hasUpvoted);
      toast.success(response.data.hasUpvoted ? 'Upvoted!' : 'Upvote removed');
    } catch { toast.error('Failed to upvote'); }
    finally { setUpvoting(false); }
  };

  const handleStatusUpdate = async (e) => {
    e.preventDefault();
    if (!newStatus) return;
    setUpdatingStatus(true);
    try {
      await issuesAPI.updateStatus(id, { status: newStatus, comment: statusComment });
      toast.success('Status updated successfully');
      setShowStatusModal(false);
      fetchIssueDetails();
    } catch { toast.error('Failed to update status'); }
    finally { setUpdatingStatus(false); }
  };

  const handleCopyCoords = () => {
    const lat = issue.location.coordinates[1];
    const lng = issue.location.coordinates[0];
    navigator.clipboard.writeText(formatCoords(lat, lng).full).then(() => {
      setCoordsCopied(true);
      toast.success('Coordinates copied!');
      setTimeout(() => setCoordsCopied(false), 2000);
    }).catch(() => toast.error('Failed to copy coordinates'));
  };

  const handleOpenGoogleMaps = () => {
    const lat = issue.location.coordinates[1];
    const lng = issue.location.coordinates[0];
    window.open(`https://www.google.com/maps?q=${lat},${lng}`, '_blank', 'noopener,noreferrer');
  };

  if (loading) return <Skeleton />;
  if (!issue) return (
    <div className="flex flex-col items-center justify-center h-80 gap-3">
      <p className="text-sm text-stone-400">Issue not found</p>
      <button onClick={() => navigate('/map')} className="text-sm text-blue-600 bg-transparent border-none cursor-pointer">
        ← Back to map
      </button>
    </div>
  );

  const cat    = categoryConfig[issue.category] || categoryConfig.other;
  const st     = statusConfig[issue.status]     || statusConfig.closed;
  const photos = issue.photos || [];
  const lat    = issue.location.coordinates[1];
  const lng    = issue.location.coordinates[0];
  const coords = formatCoords(lat, lng);

  return (
    <>
      <style>{`
        @keyframes id-spin  { to { transform: rotate(360deg); } }
        @keyframes id-pulse { 0%,100%{opacity:1} 50%{opacity:0.4} }

        .issue-map { position:relative; z-index:0; }
        .issue-map .leaflet-pane,
        .issue-map .leaflet-top,
        .issue-map .leaflet-bottom { z-index:0 !important; }
        .issue-map .leaflet-control { z-index:1 !important; }
        .issue-map .leaflet-control-zoom {
          border:1px solid rgba(0,0,0,0.07) !important; border-radius:8px !important;
          overflow:hidden; box-shadow:0 2px 8px rgba(0,0,0,0.07) !important;
        }
        .issue-map .leaflet-control-zoom a {
          background:rgba(255,255,255,0.95) !important; color:#9ca3af !important;
          border:none !important; border-bottom:1px solid rgba(0,0,0,0.05) !important;
          width:28px !important; height:28px !important; line-height:28px !important; font-size:14px !important;
        }
        .issue-map .leaflet-control-zoom a:hover { background:#f5f2ed !important; color:#0f0e0d !important; }
        .issue-map .leaflet-control-zoom-out { border-bottom:none !important; }
        .issue-map .leaflet-attribution-flag { display:none !important; }
        .issue-map .leaflet-control-attribution {
          background:rgba(245,242,237,0.85) !important; color:#c4bfb8 !important; font-size:9px !important;
        }

        .id-input:focus { border-color:#0f0e0d !important; background:#fff !important; outline:none; }
        .id-photo-thumb:hover { opacity:1 !important; }
      `}</style>

      <div className="min-h-screen bg-[#f9f9f8] pt-20 sm:pt-24 pb-12" style={{ fontFamily: "'DM Sans', sans-serif" }}>
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">

          {/* ── Back ── */}
          <button
            onClick={() => navigate(-1)}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-stone-300 hover:text-stone-800 transition-colors mb-5 bg-transparent border-none cursor-pointer p-0"
          >
            <FiArrowLeft size={13} /> Back
          </button>

          {/* ── Main grid ── */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-3 items-start">

            {/* ════ LEFT ════ */}
            <div className="lg:col-span-2 flex flex-col gap-2.5">

              {/* Title card */}
              <div className="bg-white rounded-xl border border-stone-100 px-5 py-5 sm:px-6 sm:py-6">
                <div className="flex flex-wrap items-center gap-1.5 mb-4">
                  <span className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-semibold capitalize ${cat.badge}`}>
                    <span className={`w-1.5 h-1.5 rounded-full flex-shrink-0 ${cat.dot}`} />
                    {issue.category}
                  </span>
                  <span className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-semibold ${st.badge}`}>
                    <span className={`w-1.5 h-1.5 rounded-full flex-shrink-0 ${st.dot}`} />
                    {st.label}
                  </span>
                </div>
                <h1 className="text-2xl sm:text-3xl font-bold text-stone-900 tracking-tight leading-tight mb-1.5">
                  {issue.title}
                </h1>
                <p className="text-sm text-stone-500 leading-relaxed whitespace-pre-wrap m-0">
                  {issue.description}
                </p>
              </div>

              {/* Photos */}
              {photos.length > 0 && (
                <div className="bg-white rounded-xl border border-stone-100 px-5 py-5">
                  <p className="text-[10px] font-bold tracking-widest uppercase text-stone-300 mb-3 m-0">
                    Photos · {photos.length}
                  </p>
                  <div className="rounded-lg overflow-hidden bg-stone-100 mb-2.5 h-52 sm:h-64 md:h-72">
                    <img src={photos[activePhoto].url} alt="issue" className="w-full h-full object-cover block" />
                  </div>
                  {photos.length > 1 && (
                    <div className="flex gap-2 flex-wrap">
                      {photos.map((photo, i) => (
                        <button
                          key={i}
                          onClick={() => setActivePhoto(i)}
                          className="id-photo-thumb w-14 h-14 rounded-lg overflow-hidden p-0 bg-transparent cursor-pointer flex-shrink-0 transition-all duration-100 border-2"
                          style={{
                            borderColor: activePhoto === i ? '#0f0e0d' : 'transparent',
                            opacity: activePhoto === i ? 1 : 0.5,
                          }}
                        >
                          <img src={photo.url} alt="" className="w-full h-full object-cover block" />
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {/* Comments */}
              <CommentSection issueId={id} issueAuthorId={issue.createdBy?._id} compact />

              {/* Status history */}
              {statusHistory.length > 0 && (
                <div className="bg-white rounded-xl border border-stone-100 px-5 py-5">
                  <p className="text-[10px] font-bold tracking-widest uppercase text-stone-300 mb-4 m-0">
                    Status History
                  </p>
                  <div className="flex flex-col">
                    {statusHistory.map((entry, i) => {
                      const s = statusConfig[entry.status] || statusConfig.closed;
                      return (
                        <div key={i} className="flex gap-3">
                          <div className="flex flex-col items-center flex-shrink-0">
                            <span className={`w-2 h-2 rounded-full mt-1 flex-shrink-0 ${s.dot}`} />
                            {i < statusHistory.length - 1 && (
                              <div className="w-px flex-1 bg-stone-100 my-1" />
                            )}
                          </div>
                          <div className={i < statusHistory.length - 1 ? 'pb-4' : ''}>
                            <span className={`text-xs font-bold ${s.badge.split(' ')[1]}`}>{s.label}</span>
                            {entry.comment && (
                              <p className="text-[12.5px] text-stone-500 mt-0.5 mb-0.5 leading-snug">{entry.comment}</p>
                            )}
                            <p className="text-[11px] text-stone-300 m-0">
                              {new Date(entry.changedAt).toLocaleString('en-IN', {
                                day: 'numeric', month: 'short', year: 'numeric',
                                hour: '2-digit', minute: '2-digit',
                              })}
                            </p>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

            </div>

            {/* ════ RIGHT ════ */}
            <div className="flex flex-col gap-3 order-first lg:order-none">

              {/* Map card */}
              <div className="bg-white rounded-xl border border-stone-100 px-5 py-5">
                <p className="text-[10px] font-bold tracking-widest uppercase text-stone-300 mb-3 m-0">Location</p>

                <div className="issue-map rounded-lg overflow-hidden border border-stone-200 h-44 sm:h-48 mb-3">
                  <MapContainer
                    center={[lat, lng]}
                    zoom={15}
                    minZoom={11}
                    maxBounds={PRAYAGRAJ_MAX_BOUNDS}
                    maxBoundsViscosity={1.0}
                    style={{ height: '100%', width: '100%' }}
                    zoomControl
                    scrollWheelZoom
                  >
                    <TileLayer
                      attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
                      url="https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png"
                    />
                    <Marker position={[lat, lng]} icon={createPinIcon(cat.pin)} />
                  </MapContainer>
                </div>

                {issue.address && (
                  <div className="flex items-start gap-1.5 mb-3">
                    <FiMapPin size={11} className="text-stone-300 flex-shrink-0 mt-0.5" />
                    <p className="text-[11.5px] text-stone-400 m-0 leading-snug">{issue.address}</p>
                  </div>
                )}

                {/* Coordinates box */}
                <div className="px-3 py-2.5 bg-stone-50 border border-stone-200 rounded-lg mb-2.5">
                  <p className="text-[9px] font-bold tracking-widest uppercase text-stone-300 mb-1.5 m-0">Coordinates</p>
                  {[{ label: 'Lat', val: coords.lat }, { label: 'Lng', val: coords.lng }].map(r => (
                    <div key={r.label} className="flex items-center gap-2 last:mb-0 mb-0.5">
                      <span className="text-[9px] font-bold text-stone-300 uppercase w-5 flex-shrink-0">{r.label}</span>
                      <span className="text-[11px] font-mono text-stone-500 select-all">{r.val}</span>
                    </div>
                  ))}
                </div>

                {/* Copy + Maps */}
                <div className="flex gap-1.5">
                  <button
                    onClick={handleCopyCoords}
                    className={`flex-1 flex items-center justify-center gap-1.5 py-1.5 rounded-lg text-[11px] font-semibold cursor-pointer transition-all duration-150 border ${
                      coordsCopied
                        ? 'bg-green-50 border-green-200 text-green-700'
                        : 'bg-transparent border-stone-200 text-stone-400 hover:bg-stone-50 hover:text-stone-700 hover:border-stone-300'
                    }`}
                  >
                    <FiCopy size={10} />
                    {coordsCopied ? 'Copied!' : 'Copy'}
                  </button>
                  <button
                    onClick={handleOpenGoogleMaps}
                    className="flex-1 flex items-center justify-center gap-1.5 py-1.5 rounded-lg text-[11px] font-semibold bg-transparent border border-stone-200 text-stone-400 hover:bg-stone-50 hover:text-stone-700 hover:border-stone-300 cursor-pointer transition-all duration-150"
                  >
                    <FiExternalLink size={10} />
                    Maps
                  </button>
                </div>
              </div>

              {/* ── Details + Actions ── */}
              <div className="bg-white rounded-xl border border-stone-100 px-5 py-5">

                <p className="text-[10px] font-bold tracking-widest uppercase text-stone-300 mb-3 m-0">Details</p>
                <div className="flex flex-col gap-2.5 mb-4">
                  <div className="flex items-center gap-2">
                    <FiUser size={12} className="text-stone-300 flex-shrink-0" />
                    <span className="text-[13px] text-stone-500">{issue.createdBy?.name || 'Anonymous'}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <FiCalendar size={12} className="text-stone-300 flex-shrink-0" />
                    <span className="text-[13px] text-stone-500">
                      {new Date(issue.createdAt).toLocaleDateString('en-IN', {
                        day: 'numeric', month: 'short', year: 'numeric',
                      })}
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <FiArrowUp size={12} className="text-stone-300 flex-shrink-0" />
                    <span className="text-[13px] text-stone-500">
                      {issue.upvoteCount || 0} upvote{issue.upvoteCount !== 1 ? 's' : ''}
                    </span>
                  </div>
                </div>

                <div className="h-px bg-stone-100 mb-3" />

                <p className="text-[10px] font-bold tracking-widest uppercase text-stone-300 mb-2.5 m-0">Actions</p>

                <div className="flex gap-1.5 mb-1.5">
                  <button
                    onClick={handleUpvote}
                    disabled={upvoting}
                    className={`flex-1 flex items-center justify-center gap-1.5 py-[7px] rounded-lg text-xs font-semibold transition-all duration-150 border cursor-pointer ${
                      hasUpvoted
                        ? 'bg-blue-50 border-blue-200 text-blue-600'
                        : 'bg-stone-900 border-transparent text-white hover:bg-stone-700'
                    } ${upvoting ? 'opacity-60 cursor-not-allowed' : ''}`}
                    style={{ boxShadow: hasUpvoted ? 'none' : '0 1px 3px rgba(0,0,0,0.12)' }}
                  >
                    <FiArrowUp size={11} strokeWidth={2.5} />
                    {upvoting ? '…' : hasUpvoted ? 'Upvoted' : 'Upvote'}
                  </button>

                  <ShareIssueButton
                    issueId={issue._id}
                    issueTitle={issue.title}
                    compact
                  />
                </div>

                {isAuthority && (
                  <button
                    onClick={() => setShowStatusModal(true)}
                    className="w-full py-[7px] rounded-lg text-xs font-semibold bg-stone-50 border border-stone-200 text-stone-500 hover:bg-stone-100 hover:text-stone-800 hover:border-stone-300 transition-all duration-150 cursor-pointer tracking-wide"
                  >
                    Update Status
                  </button>
                )}

              </div>

              {/* ── Progress Card ── */}
              <div className="bg-white rounded-xl border border-stone-100 px-5 py-5">
                <p className="text-[10px] font-bold tracking-widest uppercase text-stone-300 mb-4 m-0">Progress</p>
                {(() => {
                  const FLOW = [
                    { key: 'reported',    label: 'Reported',    desc: 'Issue filed'     },
                    { key: 'in-progress', label: 'In Progress', desc: 'Being addressed' },
                    { key: 'resolved',    label: 'Resolved',    desc: 'Work completed'  },
                    { key: 'closed',      label: 'Closed',      desc: 'Case closed'     },
                  ];
                  const ORDER = { reported: 0, 'in-progress': 1, resolved: 2, closed: 3 };
                  const currentIdx = ORDER[issue.status] ?? 0;

                  const stepStyle = (idx) => {
                    if (idx < currentIdx)  return { dot: 'bg-green-500',  line: 'bg-green-200', label: 'text-stone-600', desc: 'text-stone-400' };
                    if (idx === currentIdx) return { dot: 'bg-stone-900',  line: 'bg-stone-200', label: 'text-stone-900', desc: 'text-stone-500' };
                    return                        { dot: 'bg-stone-200',  line: 'bg-stone-100', label: 'text-stone-300', desc: 'text-stone-300' };
                  };

                  return (
                    <div className="flex flex-col">
                      {FLOW.map((step, i) => {
                        const s = stepStyle(i);
                        const isLast = i === FLOW.length - 1;
                        const isCurrent = i === currentIdx;
                        const isDone = i < currentIdx;
                        const histEntry = statusHistory.filter(h => h.status === step.key).slice(-1)[0];
                        return (
                          <div key={step.key} className="flex gap-3">
                            <div className="flex flex-col items-center flex-shrink-0 w-4">
                              <div className={`w-2.5 h-2.5 rounded-full flex-shrink-0 mt-[2px] ${s.dot} ${isCurrent ? 'ring-2 ring-offset-1 ring-stone-300' : ''}`} />
                              {!isLast && <div className={`w-px flex-1 my-1 ${s.line}`} style={{ minHeight: 20 }} />}
                            </div>
                            <div className={`${isLast ? 'pb-0' : 'pb-3'}`}>
                              <div className="flex items-center gap-1.5 mb-px">
                                <span className={`text-[13px] font-semibold leading-tight ${s.label}`}>{step.label}</span>
                                {isCurrent && (
                                  <span className="text-[8.5px] font-bold bg-stone-900 text-white px-1.5 py-px rounded-full tracking-widest uppercase leading-none">
                                    Now
                                  </span>
                                )}
                                {isDone && (
                                  <span className="text-xs text-green-500 font-bold">✓</span>
                                )}
                              </div>
                              <p className={`text-[11.5px] m-0 leading-tight ${s.desc}`}>
                                {histEntry
                                  ? new Date(histEntry.changedAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })
                                  : step.desc
                                }
                              </p>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  );
                })()}
              </div>

            </div>
          </div>

        </div>
      </div>

      {/* ── Status Modal ── */}
      {showStatusModal && (
        <div
          onClick={e => e.target === e.currentTarget && setShowStatusModal(false)}
          className="fixed inset-0 z-[2000] flex items-center justify-center px-4"
        >
          <div
            onClick={() => setShowStatusModal(false)}
            className="fixed inset-0"
            style={{
              background: 'rgba(15,14,13,0.28)',
              backdropFilter: 'blur(6px)',
              WebkitBackdropFilter: 'blur(6px)',
            }}
          />
          <div
            onClick={e => e.stopPropagation()}
            className="relative z-10 w-full max-w-sm bg-white rounded-2xl border border-stone-100 shadow-2xl px-5 pt-5 pb-4"
          >
            <button
              onClick={() => setShowStatusModal(false)}
              className="absolute top-3 right-3 w-6 h-6 rounded-md bg-stone-100 hover:bg-stone-200 flex items-center justify-center text-stone-400 hover:text-stone-700 transition-colors border-none cursor-pointer"
            >
              <FiX size={11} />
            </button>

            <p className="text-[10px] font-bold tracking-widest uppercase text-stone-300 mb-1 m-0">Update Status</p>
            <h3 className="text-sm font-bold text-stone-900 mb-4 tracking-tight leading-snug pr-6 mt-1">
              {issue.title}
            </h3>

            <div className="h-px bg-stone-100 mb-4" />

            <form onSubmit={handleStatusUpdate}>
              <div className="mb-3">
                <label className="block text-[10px] font-bold tracking-widest uppercase text-stone-400 mb-1.5">
                  New Status
                </label>
                <div className="relative">
                  <select
                    value={newStatus}
                    onChange={e => setNewStatus(e.target.value)}
                    required
                    className="id-input w-full px-3 py-2 text-[13px] bg-stone-50 border border-stone-200 rounded-lg text-stone-800 appearance-none cursor-pointer pr-8 transition-colors"
                    style={{ fontFamily: "'DM Sans', sans-serif" }}
                  >
                    <option value="">Select status…</option>
                    <option value="reported">Reported</option>
                    <option value="in-progress">In Progress</option>
                    <option value="resolved">Resolved</option>
                    <option value="closed">Closed</option>
                  </select>
                  <FiChevronDown
                    size={13}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-stone-400 pointer-events-none"
                  />
                </div>
              </div>

              <div className="mb-5">
                <label className="block text-[10px] font-bold tracking-widest uppercase text-stone-400 mb-1.5">
                  Comment{' '}
                  <span className="font-normal normal-case tracking-normal text-stone-300">· optional</span>
                </label>
                <textarea
                  value={statusComment}
                  onChange={e => setStatusComment(e.target.value)}
                  rows={3}
                  placeholder="Add a note about this update…"
                  className="id-input w-full px-3 py-2 text-[13px] bg-stone-50 border border-stone-200 rounded-lg text-stone-800 resize-none leading-relaxed transition-colors"
                  style={{ fontFamily: "'DM Sans', sans-serif" }}
                />
              </div>

              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setShowStatusModal(false)}
                  className="flex-1 h-9 rounded-lg border border-stone-200 bg-transparent text-[12.5px] font-semibold text-stone-500 hover:bg-stone-50 cursor-pointer transition-colors"
                  style={{ fontFamily: "'DM Sans', sans-serif" }}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={updatingStatus || !newStatus}
                  className={`flex-1 h-9 rounded-lg border-none text-[12.5px] font-semibold flex items-center justify-center gap-1.5 transition-colors ${
                    updatingStatus || !newStatus
                      ? 'bg-stone-200 text-stone-400 cursor-not-allowed'
                      : 'bg-stone-900 text-white hover:bg-stone-700 cursor-pointer'
                  }`}
                  style={{ fontFamily: "'DM Sans', sans-serif" }}
                >
                  {updatingStatus ? (
                    <>
                      <div style={{
                        width: 12, height: 12,
                        border: '2px solid rgba(255,255,255,0.3)',
                        borderTopColor: '#fff',
                        borderRadius: '50%',
                        animation: 'id-spin 0.7s linear infinite',
                      }} />
                      Updating…
                    </>
                  ) : (
                    <>Update <FiArrowRight size={12} /></>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
};

export default IssueDetails;