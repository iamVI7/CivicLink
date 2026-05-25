// pages/ReportIssue.jsx
// ── Responsive for small screens; all functionalities preserved ──
import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { issuesAPI } from '../services/api';
import { getUserLocation, isWithinPrayagraj, PRAYAGRAJ_BOUNDS, PRAYAGRAJ_CENTER } from '../utils/location';
import toast from 'react-hot-toast';
import { FiMapPin, FiX, FiArrowRight, FiCrosshair, FiMap, FiAlertCircle, FiPlus } from 'react-icons/fi';
import { MapContainer, TileLayer, Marker, useMapEvents, useMap } from "react-leaflet";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import DuplicateIssueAlert from '../components/Layout/DuplicateIssueAlert';

/* ─────────────────────────────────────────────
   CONSTANTS
───────────────────────────────────────────── */

const F = "'DM Sans', sans-serif";

const PRAYAGRAJ_MAX_BOUNDS = [
  [PRAYAGRAJ_BOUNDS.minLat - 0.05, PRAYAGRAJ_BOUNDS.minLng - 0.05],
  [PRAYAGRAJ_BOUNDS.maxLat + 0.05, PRAYAGRAJ_BOUNDS.maxLng + 0.05],
];

const categoryColors = {
  pothole:      "#ef4444",
  garbage:      "#22c55e",
  streetlight:  "#f59e0b",
  waterlogging: "#3b82f6",
  encroachment: "#a855f7",
  other:        "#64748b",
};

const CATEGORIES = [
  { value: 'pothole',      label: 'Pothole',      emoji: '🕳️' },
  { value: 'garbage',      label: 'Garbage',      emoji: '🗑️' },
  { value: 'streetlight',  label: 'Streetlight',  emoji: '💡' },
  { value: 'waterlogging', label: 'Waterlogging', emoji: '💧' },
  { value: 'encroachment', label: 'Encroachment', emoji: '🚧' },
  { value: 'other',        label: 'Other',        emoji: '📌' },
];

const STEPS = [
  { num: 1, label: 'Category' },
  { num: 2, label: 'Details'  },
  { num: 3, label: 'Location' },
  { num: 4, label: 'Photos'   },
];

/* ─────────────────────────────────────────────
   MAP UTILITIES
───────────────────────────────────────────── */

const createPinIcon = (color = "#3b82f6") => new L.DivIcon({
  className: "",
  html: `
    <div style="position:relative;width:32px;height:40px;">
      <div style="position:absolute;top:0;left:50%;transform:translateX(-50%) rotate(-45deg);width:28px;height:28px;border-radius:50% 50% 50% 0;background:${color};box-shadow:0 4px 12px ${color}55;"></div>
      <div style="position:absolute;top:4px;left:50%;transform:translateX(-50%);width:20px;height:20px;border-radius:50%;background:white;display:flex;align-items:center;justify-content:center;font-size:10px;">📍</div>
      <div style="position:absolute;bottom:0;left:50%;transform:translateX(-50%);width:6px;height:3px;background:rgba(0,0,0,0.1);border-radius:50%;filter:blur(1px);"></div>
    </div>`,
  iconSize: [32, 40],
  iconAnchor: [16, 40],
});

const MapClickHandler = ({ setLocation }) => {
  useMapEvents({
    click(e) {
      const { lat, lng } = e.latlng;
      if (!isWithinPrayagraj(lat, lng)) {
        toast.error('This platform currently supports Prayagraj only.', { icon: '📍', style: { fontSize: '13px' } });
        return;
      }
      setLocation({ lat, lng });
    }
  });
  return null;
};

const BoundsEnforcer = () => {
  const map = useMap();
  useEffect(() => {
    map.setMaxBounds(PRAYAGRAJ_MAX_BOUNDS);
    map.setMinZoom(11);
  }, [map]);
  return null;
};

const FlyToPreset = ({ coords }) => {
  const map = useMap();
  useEffect(() => {
    if (coords) map.flyTo([coords.lat, coords.lng], 16, { duration: 1 });
  }, [coords, map]);
  return null;
};

const LeafletOverrides = () => (
  <style>{`
    .report-map .leaflet-control-zoom {
      border: 1px solid rgba(0,0,0,0.07) !important;
      border-radius: 8px !important; overflow: hidden;
      box-shadow: 0 2px 8px rgba(0,0,0,0.07) !important;
    }
    .report-map .leaflet-control-zoom a {
      background: rgba(255,255,255,0.95) !important;
      color: #9ca3af !important; border: none !important;
      border-bottom: 1px solid rgba(0,0,0,0.05) !important;
      width: 28px !important; height: 28px !important; line-height: 28px !important;
      font-size: 14px !important; transition: all 0.15s !important;
    }
    .report-map .leaflet-control-zoom a:hover { background: #f5f2ed !important; color: #0f0e0d !important; }
    .report-map .leaflet-control-zoom-out { border-bottom: none !important; }
    .report-map .leaflet-attribution-flag { display: none !important; }
    .report-map .leaflet-control-attribution { background: rgba(245,242,237,0.85) !important; color: #c4bfb8 !important; font-size: 9px !important; }
  `}</style>
);

/* ─────────────────────────────────────────────
   STEP INDICATOR
───────────────────────────────────────────── */

const StepIndicator = ({ formData }) => {
  const step = !formData.category ? 1
    : (!formData.title || !formData.description) ? 2
    : !formData.location ? 3
    : 4;

  return (
    <div style={{ display:'flex', alignItems:'center', justifyContent:'space-between', marginBottom:24, fontFamily:F }}>
      {STEPS.map((s, i) => {
        const done   = s.num < step;
        const active = s.num === step;
        return (
          <React.Fragment key={s.num}>
            <div style={{ display:'flex', alignItems:'center', gap:6 }}>
              <div style={{
                width:22, height:22, borderRadius:'50%',
                display:'flex', alignItems:'center', justifyContent:'center',
                fontSize:9, fontWeight:700, flexShrink:0,
                background: done ? '#22c55e' : active ? '#0f0e0d' : '#f0ede8',
                color: done || active ? '#fff' : '#c4bfb8',
                transition:'all 0.2s',
              }}>
                {done ? '✓' : s.num}
              </div>
              <span style={{
                fontSize:10.5, fontWeight:600,
                color: active ? '#0f0e0d' : done ? '#16a34a' : '#c4bfb8',
              }}
                className="ri-step-label"
              >
                {s.label}
              </span>
            </div>
            {i < STEPS.length - 1 && (
              <div style={{ flex:1, height:1, margin:'0 8px', background: done ? '#86efac' : '#ebe8e3' }} />
            )}
          </React.Fragment>
        );
      })}
      {/* Show labels only on ≥380px */}
      <style>{`
        .ri-step-label { display: none; }
        @media (min-width: 380px) { .ri-step-label { display: inline !important; } }
      `}</style>
    </div>
  );
};

/* ─────────────────────────────────────────────
   SHARED INPUT STYLE
───────────────────────────────────────────── */

const inputSx = {
  width:'100%', padding:'9px 12px',
  fontSize:13, fontFamily:F,
  background:'#fafaf8', border:'1px solid #e5e0d8',
  borderRadius:8, color:'#0f0e0d',
  outline:'none', transition:'border-color 0.15s',
  boxSizing:'border-box',
};

/* ─────────────────────────────────────────────
   MAIN COMPONENT
───────────────────────────────────────────── */

const ReportIssue = () => {
  const navigate   = useNavigate();
  const routeState = useLocation().state;
  const { isAuthenticated } = useAuth();

  const presetCoords = routeState?.lat && routeState?.lng
    ? { lat: routeState.lat, lng: routeState.lng }
    : null;

  const [formData, setFormData] = useState({
    title: '', description: '', category: 'pothole',
    location: presetCoords || null,
    address: presetCoords ? 'Location selected on map' : '',
  });
  const [photos,             setPhotos]             = useState([]);
  const [photoPreviews,      setPhotoPreviews]      = useState([]);
  const [loading,            setLoading]            = useState(false);
  const [gettingLocation,    setGettingLocation]    = useState(false);
  const [showMap,            setShowMap]            = useState(!!presetCoords);
  const [duplicates,         setDuplicates]         = useState([]);
  const [duplicateDismissed, setDuplicateDismissed] = useState(false);

  useEffect(() => {
    if (!isAuthenticated) { toast.error('Please login to report an issue'); navigate('/login'); }
  }, [isAuthenticated, navigate]);

  const runDuplicateCheck = useCallback(async (location, category) => {
    if (!location) return;
    try {
      const res = await issuesAPI.checkDuplicate(location.lng, location.lat, category);
      setDuplicates(res.data.duplicates || []);
      setDuplicateDismissed(false);
    } catch { setDuplicates([]); }
  }, []);

  useEffect(() => {
    if (formData.location) runDuplicateCheck(formData.location, formData.category);
    else setDuplicates([]);
  }, [formData.location, formData.category, runDuplicateCheck]);

  const getUserCurrentLocation = () => {
    setGettingLocation(true);
    getUserLocation()
      .then(loc => {
        setFormData(prev => ({ ...prev, location: { lat: loc.lat, lng: loc.lng }, address: "Current location selected" }));
        setGettingLocation(false);
        toast.success("Location detected");
      })
      .catch(err => {
        const isPrayagrajError = err.message.includes('Prayagraj');
        toast.error(err.message, { icon: isPrayagrajError ? '📍' : '❌' });
        if (!isPrayagrajError) setShowMap(true);
        setGettingLocation(false);
      });
  };

  const handlePhotoChange = (e) => {
    const files = Array.from(e.target.files);
    if (photos.length + files.length > 5) { toast.error("Maximum 5 photos allowed"); return; }
    const valid = files.filter(f => { if (f.size > 5 * 1024 * 1024) { toast.error(`${f.name} too large`); return false; } return true; });
    setPhotos(prev => [...prev, ...valid]);
    setPhotoPreviews(prev => [...prev, ...valid.map(f => URL.createObjectURL(f))]);
  };

  const removePhoto = (i) => {
    setPhotos(prev => prev.filter((_, j) => j !== i));
    setPhotoPreviews(prev => prev.filter((_, j) => j !== i));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!formData.location) { toast.error("Please select location"); return; }
    setLoading(true);
    const fd = new FormData();
    fd.append("title",       formData.title);
    fd.append("description", formData.description);
    fd.append("category",    formData.category);
    fd.append("coordinates", JSON.stringify([formData.location.lng, formData.location.lat]));
    fd.append("address",     formData.address);
    photos.forEach(p => fd.append("photos", p));
    try {
      const res = await issuesAPI.create(fd);
      toast.success("Issue reported successfully");
      navigate(`/issue/${res.data._id}`);
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed to report issue");
    } finally { setLoading(false); }
  };

  const pinColor = categoryColors[formData.category] || "#64748b";
  const showDuplicateAlert = duplicates.length > 0 && !duplicateDismissed;

  const btnPrimary   = { onMouseEnter: e => e.currentTarget.style.background='#2d2926', onMouseLeave: e => e.currentTarget.style.background='#0f0e0d' };
  const btnSecondary = { onMouseEnter: e => e.currentTarget.style.background='#f0ede8', onMouseLeave: e => e.currentTarget.style.background='#fafaf8' };

  return (
    <>
      <LeafletOverrides />

      {/* ── Global responsive styles ── */}
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=DM+Sans:ital,opsz,wght@0,9..40,300;0,9..40,400;0,9..40,500;0,9..40,600;0,9..40,700&display=swap');

        .ri-input:focus { border-color: #0f0e0d !important; background: #fff !important; }
        .ri-cat:hover   { border-color: #c4bfb8 !important; color: #0f0e0d !important; }
        .ri-photo-add:hover { border-color: #9ca3af !important; }
        .ri-photo-add:hover .ri-photo-icon { color: #6b6560 !important; }

        @keyframes ri-spin { to { transform: rotate(360deg); } }

        /* ── Layout grid: desktop side-by-side, mobile stacked ── */
        .ri-form-grid {
          display: grid;
          grid-template-columns: 7fr 5fr;
          gap: 16px;
          align-items: start;
        }
        @media (max-width: 768px) {
          .ri-form-grid {
            grid-template-columns: 1fr;
          }
        }

        /* ── Category grid: 3 cols default, 2 cols on very small ── */
        .ri-cat-grid {
          display: grid;
          grid-template-columns: 1fr 1fr 1fr;
          gap: 7px;
        }
        @media (max-width: 380px) {
          .ri-cat-grid {
            grid-template-columns: 1fr 1fr;
          }
        }

        /* ── Outer page padding ── */
        .ri-page-wrap {
          max-width: 1080px;
          margin: 0 auto;
          padding: 0 32px;
        }
        @media (max-width: 600px) {
          .ri-page-wrap {
            padding: 0 16px;
          }
        }

        /* ── Page top padding (below fixed nav) ── */
        .ri-page {
          min-height: 100vh;
          background: #f9f9f8;
          padding-top: 88px;
          padding-bottom: 40px;
        }
        @media (max-width: 480px) {
          .ri-page {
            padding-top: 72px;
            padding-bottom: 32px;
          }
        }

        /* ── Card padding ── */
        .ri-card {
          background: #fff;
          border-radius: 12px;
          border: 1px solid #ebe8e3;
          padding: 20px 22px;
        }
        @media (max-width: 480px) {
          .ri-card {
            padding: 16px;
            border-radius: 10px;
          }
        }

        /* ── Header title size ── */
        .ri-page-title {
          font-size: 26px;
          font-weight: 700;
          color: #0f0e0d;
          margin: 0;
          letter-spacing: -0.03em;
          line-height: 1.1;
        }
        @media (max-width: 480px) {
          .ri-page-title { font-size: 21px; }
        }

        /* ── Location button row: side-by-side always, but shrink text on xs ── */
        .ri-loc-btn-label {
          display: inline;
        }
        @media (max-width: 340px) {
          .ri-loc-btn-label { display: none; }
        }

        /* ── Submit bar ── */
        .ri-submit-bar {
          margin-top: 16px;
          display: flex;
          align-items: center;
          justify-content: flex-end;
          gap: 12px;
          flex-wrap: wrap;
        }
        @media (max-width: 480px) {
          .ri-submit-bar {
            flex-direction: column;
            align-items: stretch;
          }
          .ri-submit-bar > p { text-align: center; }
          .ri-submit-btn { width: 100%; justify-content: center; }
        }

        /* ── Photo thumbnails ── */
        .ri-photo-thumb { width: 72px; height: 72px; }
        @media (max-width: 380px) {
          .ri-photo-thumb { width: 60px; height: 60px; }
          .ri-photo-add   { width: 60px !important; height: 60px !important; }
        }

        /* ── Map height on mobile ── */
        .ri-map-container { height: 230px; }
        @media (max-width: 480px) {
          .ri-map-container { height: 200px; }
        }
      `}</style>

      <div className="ri-page" style={{ fontFamily: F }}>
        <div className="ri-page-wrap">

          {/* ── Header ── */}
          <div style={{ marginBottom: 20 }}>
            <p style={{ fontSize:10, fontWeight:700, letterSpacing:'0.2em', textTransform:'uppercase', color:'#c4bfb8', margin:'0 0 6px', fontFamily:F }}>
              New Report
            </p>
            <h1 className="ri-page-title" style={{ fontFamily: F }}>
              Report a Civic Issue
            </h1>
            {presetCoords && (
              <p style={{ fontSize:12, color:'#22c55e', margin:'6px 0 0', display:'flex', alignItems:'center', gap:5, fontFamily:F }}>
                ✓ Location pre-filled from map — just complete the details below
              </p>
            )}
          </div>

          {/* ── Step indicator ── */}
          <StepIndicator formData={formData} />

          <form onSubmit={handleSubmit}>
            <div className="ri-form-grid">

              {/* ════ LEFT — Issue Info ════ */}
              <div className="ri-card" style={{ display:'flex', flexDirection:'column', gap:18 }}>

                <p style={{ fontSize:12.5, fontWeight:700, color:'#0f0e0d', margin:0, letterSpacing:'-0.01em', fontFamily:F }}>
                  Issue Information
                </p>

                {/* Category */}
                <div>
                  <p style={{ fontSize:10, fontWeight:700, letterSpacing:'0.16em', textTransform:'uppercase', color:'#c4bfb8', margin:'0 0 10px', fontFamily:F }}>
                    Category
                  </p>
                  <div className="ri-cat-grid">
                    {CATEGORIES.map(cat => {
                      const active = formData.category === cat.value;
                      return (
                        <button
                          key={cat.value}
                          type="button"
                          onClick={() => setFormData({ ...formData, category: cat.value })}
                          className={active ? '' : 'ri-cat'}
                          style={{
                            display:'flex', alignItems:'center', gap:6,
                            padding:'8px 10px', borderRadius:8,
                            border:`1px solid ${active ? '#0f0e0d' : '#e5e0d8'}`,
                            background: active ? '#0f0e0d' : '#fafaf8',
                            color: active ? '#fff' : '#9ca3af',
                            cursor:'pointer', transition:'all 0.12s',
                            fontFamily:F, textAlign:'left',
                            minWidth: 0,
                          }}
                        >
                          <span style={{ fontSize:14, flexShrink:0 }}>{cat.emoji}</span>
                          <span style={{ fontSize:11, fontWeight:600, whiteSpace:'nowrap', overflow:'hidden', textOverflow:'ellipsis' }}>
                            {cat.label}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Title */}
                <div>
                  <p style={{ fontSize:10, fontWeight:700, letterSpacing:'0.16em', textTransform:'uppercase', color:'#c4bfb8', margin:'0 0 7px', fontFamily:F }}>
                    Title
                  </p>
                  <input
                    required
                    type="text"
                    placeholder="Short, clear description of the issue"
                    value={formData.title}
                    onChange={e => setFormData({ ...formData, title: e.target.value })}
                    className="ri-input"
                    style={inputSx}
                  />
                </div>

                {/* Description */}
                <div>
                  <p style={{ fontSize:10, fontWeight:700, letterSpacing:'0.16em', textTransform:'uppercase', color:'#c4bfb8', margin:'0 0 7px', fontFamily:F }}>
                    Description
                  </p>
                  <textarea
                    required
                    rows={5}
                    placeholder="How severe is it? How long has it been there?"
                    value={formData.description}
                    onChange={e => setFormData({ ...formData, description: e.target.value })}
                    className="ri-input"
                    style={{ ...inputSx, resize:'none', lineHeight:1.6 }}
                  />
                </div>
              </div>

              {/* ════ RIGHT — Location & Photos ════ */}
              <div style={{ display:'flex', flexDirection:'column', gap:12 }}>

                {/* Location card */}
                <div className="ri-card" style={{ display:'flex', flexDirection:'column', gap:12 }}>
                  <p style={{ fontSize:12.5, fontWeight:700, color:'#0f0e0d', margin:0, letterSpacing:'-0.01em', fontFamily:F }}>
                    Location
                  </p>

                  {/* City badge */}
                  <div style={{ display:'flex', alignItems:'center', gap:7, padding:'8px 11px', background:'#fafaf8', border:'1px solid #e5e0d8', borderRadius:8 }}>
                    <FiMapPin size={12} color="#c4bfb8" style={{ flexShrink:0 }} />
                    <span style={{ fontSize:11.5, color:'#9ca3af', fontFamily:F }}>Coverage:</span>
                    <span style={{ fontSize:11.5, fontWeight:700, color:'#0f0e0d', fontFamily:F }}>Prayagraj, UP</span>
                    <span style={{ marginLeft:'auto', width:6, height:6, borderRadius:'50%', background:'#4ade80', flexShrink:0 }} />
                  </div>

                  {/* Location buttons — before location set */}
                  {!formData.location && !showMap && (
                    <div style={{ display:'flex', gap:8 }}>
                      <button
                        type="button"
                        onClick={getUserCurrentLocation}
                        disabled={gettingLocation}
                        style={{ flex:1, display:'flex', alignItems:'center', justifyContent:'center', gap:6, padding:'9px', borderRadius:8, border:'none', background:'#0f0e0d', color:'#fff', fontSize:12.5, fontWeight:600, cursor:'pointer', fontFamily:F, transition:'background 0.15s', opacity: gettingLocation ? 0.6 : 1 }}
                        {...btnPrimary}
                      >
                        <FiCrosshair size={13} />
                        <span className="ri-loc-btn-label">{gettingLocation ? 'Locating…' : 'My Location'}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setShowMap(true)}
                        style={{ flex:1, display:'flex', alignItems:'center', justifyContent:'center', gap:6, padding:'9px', borderRadius:8, border:'1px solid #e5e0d8', background:'#fafaf8', color:'#6b6560', fontSize:12.5, fontWeight:600, cursor:'pointer', fontFamily:F, transition:'background 0.15s' }}
                        {...btnSecondary}
                      >
                        <FiMap size={13} />
                        <span className="ri-loc-btn-label">Pick on Map</span>
                      </button>
                    </div>
                  )}

                  {/* Location buttons — after location set with map visible */}
                  {formData.location && showMap && (
                    <div style={{ display:'flex', gap:8 }}>
                      <button
                        type="button"
                        onClick={getUserCurrentLocation}
                        disabled={gettingLocation}
                        style={{ flex:1, display:'flex', alignItems:'center', justifyContent:'center', gap:6, padding:'8px', borderRadius:8, border:'1px solid #e5e0d8', background:'#fafaf8', color:'#6b6560', fontSize:12, fontWeight:600, cursor:'pointer', fontFamily:F, transition:'background 0.15s', opacity: gettingLocation ? 0.6 : 1 }}
                        {...btnSecondary}
                      >
                        <FiCrosshair size={12} />
                        <span className="ri-loc-btn-label">{gettingLocation ? 'Locating…' : 'My Location'}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setShowMap(true)}
                        style={{ flex:1, display:'flex', alignItems:'center', justifyContent:'center', gap:6, padding:'8px', borderRadius:8, border:'none', background:'#0f0e0d', color:'#fff', fontSize:12, fontWeight:600, cursor:'pointer', fontFamily:F, transition:'background 0.15s' }}
                        {...btnPrimary}
                      >
                        <FiMap size={12} />
                        <span className="ri-loc-btn-label">Pick on Map</span>
                      </button>
                    </div>
                  )}

                  {/* Map */}
                  {(showMap || formData.location) && (
                    <div style={{ position:'relative', zIndex:0, isolation:'isolate' }}>
                      <div style={{ borderRadius:8, overflow:'hidden', border:'1px solid #e5e0d8' }} className="report-map">
                        <MapContainer
                          center={[PRAYAGRAJ_CENTER.lat, PRAYAGRAJ_CENTER.lng]}
                          zoom={13}
                          minZoom={11}
                          maxBounds={PRAYAGRAJ_MAX_BOUNDS}
                          maxBoundsViscosity={1.0}
                          style={{ height:'230px', width:'100%' }}
                          scrollWheelZoom={true}
                          className="ri-map-container"
                        >
                          <TileLayer
                            attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
                            url="https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png"
                          />
                          <BoundsEnforcer />
                          <MapClickHandler setLocation={loc => setFormData(prev => ({ ...prev, location: loc, address: "Location selected on map" }))} />
                          {presetCoords && <FlyToPreset coords={presetCoords} />}
                          {formData.location && (
                            <Marker position={[formData.location.lat, formData.location.lng]} icon={createPinIcon(pinColor)} />
                          )}
                        </MapContainer>
                      </div>
                      {!formData.location && (
                        <p style={{ fontSize:11, color:'#c4bfb8', margin:'6px 0 0', display:'flex', alignItems:'center', gap:4, fontFamily:F }}>
                          <FiMapPin size={10} /> Tap anywhere in Prayagraj to drop a pin
                        </p>
                      )}
                    </div>
                  )}

                  {/* Location confirmed */}
                  {formData.location && (
                    <div style={{ display:'flex', alignItems:'center', gap:8, padding:'9px 12px', background:'#f0fdf4', border:'1px solid #bbf7d0', borderRadius:8, flexWrap:'wrap' }}>
                      <span style={{ width:6, height:6, borderRadius:'50%', background:'#22c55e', flexShrink:0 }} />
                      <span style={{ fontSize:12.5, fontWeight:600, color:'#16a34a', fontFamily:F }}>Location pinned</span>
                      <span style={{ marginLeft:'auto', fontSize:10.5, color:'#4ade80', fontFamily:'monospace' }}>
                        {formData.location.lat.toFixed(4)}, {formData.location.lng.toFixed(4)}
                      </span>
                      <button
                        type="button"
                        onClick={() => { setFormData(prev => ({ ...prev, location:null, address:'' })); setShowMap(false); setDuplicates([]); }}
                        style={{ background:'none', border:'none', cursor:'pointer', color:'#4ade80', display:'flex', padding:0 }}
                        onMouseEnter={e=>{ e.currentTarget.style.color='#16a34a'; }}
                        onMouseLeave={e=>{ e.currentTarget.style.color='#4ade80'; }}
                      >
                        <FiX size={13} />
                      </button>
                    </div>
                  )}

                  {/* Duplicate alert */}
                  {showDuplicateAlert && (
                    <DuplicateIssueAlert
                      duplicates={duplicates}
                      onDismiss={() => setDuplicateDismissed(true)}
                    />
                  )}
                </div>

                {/* Photos card */}
                <div className="ri-card">
                  <p style={{ fontSize:10, fontWeight:700, letterSpacing:'0.16em', textTransform:'uppercase', color:'#c4bfb8', margin:'0 0 12px', fontFamily:F }}>
                    Photos · {photos.length}/5
                  </p>
                  <div style={{ display:'flex', flexWrap:'wrap', gap:8 }}>
                    {photoPreviews.map((img, i) => (
                      <div key={i} style={{ position:'relative' }}>
                        <img
                          src={img}
                          alt=""
                          className="ri-photo-thumb"
                          style={{ objectFit:'cover', borderRadius:8, border:'1px solid #e5e0d8', display:'block' }}
                        />
                        <button
                          type="button"
                          onClick={() => removePhoto(i)}
                          style={{ position:'absolute', top:-6, right:-6, width:18, height:18, borderRadius:'50%', background:'#0f0e0d', color:'#fff', border:'none', cursor:'pointer', display:'flex', alignItems:'center', justifyContent:'center' }}
                          onMouseEnter={e=>{ e.currentTarget.style.background='#dc2626'; }}
                          onMouseLeave={e=>{ e.currentTarget.style.background='#0f0e0d'; }}
                        >
                          <FiX size={9} />
                        </button>
                      </div>
                    ))}

                    {photos.length < 5 && (
                      <label
                        className="ri-photo-add"
                        style={{ width:72, height:72, display:'flex', flexDirection:'column', alignItems:'center', justifyContent:'center', gap:4, borderRadius:8, border:'2px dashed #e5e0d8', cursor:'pointer', transition:'border-color 0.12s' }}
                      >
                        <FiPlus size={16} color="#c4bfb8" className="ri-photo-icon" style={{ transition:'color 0.12s' }} />
                        <span style={{ fontSize:10, color:'#c4bfb8', fontWeight:600, fontFamily:F }}>Add</span>
                        <input type="file" multiple accept="image/*" onChange={handlePhotoChange} style={{ display:'none' }} />
                      </label>
                    )}
                  </div>
                </div>

              </div>
              {/* ════ END RIGHT ════ */}
            </div>

            {/* ── Submit ── */}
            <div className="ri-submit-bar">
              {!formData.location && (
                <p style={{ fontSize:11.5, color:'#c4bfb8', display:'flex', alignItems:'center', gap:5, fontFamily:F, margin:0 }}>
                  <FiAlertCircle size={11} /> Pin a location to submit
                </p>
              )}
              <button
                type="submit"
                disabled={loading || !formData.location}
                className="ri-submit-btn"
                style={{
                  display:'inline-flex', alignItems:'center', gap:7,
                  padding:'10px 20px', borderRadius:8,
                  border:'none',
                  background: loading || !formData.location ? '#e5e0d8' : '#0f0e0d',
                  color: loading || !formData.location ? '#c4bfb8' : '#fff',
                  fontSize:13, fontWeight:600,
                  cursor: loading || !formData.location ? 'not-allowed' : 'pointer',
                  fontFamily:F, transition:'background 0.15s',
                }}
                onMouseEnter={e=>{ if (!loading && formData.location) e.currentTarget.style.background='#2d2926'; }}
                onMouseLeave={e=>{ if (!loading && formData.location) e.currentTarget.style.background='#0f0e0d'; }}
              >
                {loading ? (
                  <>
                    <div style={{ width:13, height:13, border:'2px solid rgba(255,255,255,0.3)', borderTopColor:'#fff', borderRadius:'50%', animation:'ri-spin 0.7s linear infinite' }} />
                    Submitting…
                  </>
                ) : (
                  <>Submit Report <FiArrowRight size={13} /></>
                )}
              </button>
            </div>

          </form>
        </div>
      </div>
    </>
  );
};

export default ReportIssue;