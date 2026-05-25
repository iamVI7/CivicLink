import React, { useEffect, useCallback, useState } from "react";
import { Link } from "react-router-dom";
import { MapContainer, TileLayer, Marker, Popup, useMap } from "react-leaflet";
import { useNavigate } from "react-router-dom";
import L from "leaflet";
import axios from "axios";
import { FiMap, FiCheckCircle, FiUsers, FiArrowRight, FiArrowUpRight } from "react-icons/fi";
import { PRAYAGRAJ_BOUNDS, PRAYAGRAJ_CENTER } from "../utils/location";
import { useSocket } from "../context/SocketContext";

/* ─────────────────────────────────────────────
   Static data
───────────────────────────────────────────── */
const categoryColors = {
  pothole:      "#ef4444",
  garbage:      "#22c55e",
  streetlight:  "#f59e0b",
  waterlogging: "#3b82f6",
  encroachment: "#a855f7",
  other:        "#64748b",
};
const categoryLabels = {
  pothole: "Pothole", garbage: "Garbage", streetlight: "Streetlight",
  waterlogging: "Waterlogging", encroachment: "Encroachment", other: "Other",
};
const categoryEmojis = {
  pothole: "🕳️", garbage: "🗑️", streetlight: "💡",
  waterlogging: "💧", encroachment: "🚧", other: "📍",
};

const PRAYAGRAJ_MAX_BOUNDS = [
  [PRAYAGRAJ_BOUNDS.minLat - 0.05, PRAYAGRAJ_BOUNDS.minLng - 0.05],
  [PRAYAGRAJ_BOUNDS.maxLat + 0.05, PRAYAGRAJ_BOUNDS.maxLng + 0.05],
];

const FEAT_PILLS = [
  { Icon: FiMap,         label: "Interactive Map",  color: "#0ea5e9", bg: "rgba(14,165,233,0.1)"  },
  { Icon: FiCheckCircle, label: "Track Resolution", color: "#10b981", bg: "rgba(16,185,129,0.1)"  },
  { Icon: FiUsers,       label: "Community Power",  color: "#8b5cf6", bg: "rgba(139,92,246,0.1)" },
];

const WIM_STEPS = [
  { n: "01", title: "Spot it",  body: "See a problem in your neighborhood? Photograph it, drop a pin on the map, and describe it in seconds." },
  { n: "02", title: "Track it", body: "Every issue gets a public thread. Watch it move from reported to in progress to resolved — transparently." },
  { n: "03", title: "Fix it",   body: "The community upvotes issues by urgency. Authorities see what matters most. Nothing gets buried or forgotten." },
];

/* ─────────────────────────────────────────────
   Map helpers
───────────────────────────────────────────── */
const createCategoryIcon = (color, category) => {
  const emoji = categoryEmojis[category] || "📍";
  return new L.DivIcon({
    className: "",
    html: `
      <style>
        @keyframes markerPulse {
          0%   { transform:translate(-50%,-60%) scale(0.8); opacity:0.7; }
          70%  { transform:translate(-50%,-60%) scale(2.4); opacity:0; }
          100% { transform:translate(-50%,-60%) scale(2.4); opacity:0; }
        }
      </style>
      <div style="position:relative;width:36px;height:44px;">
        <div style="position:absolute;top:50%;left:50%;width:36px;height:36px;border-radius:50%;background:${color}30;animation:markerPulse 2.4s ease-out infinite;"></div>
        <div style="position:absolute;top:0;left:50%;transform:translateX(-50%) rotate(-45deg);width:32px;height:32px;border-radius:50% 50% 50% 0;background:${color};box-shadow:0 4px 14px ${color}60,0 2px 4px rgba(0,0,0,0.15);"></div>
        <div style="position:absolute;top:4px;left:50%;transform:translateX(-50%);width:24px;height:24px;border-radius:50%;background:white;display:flex;align-items:center;justify-content:center;font-size:12px;line-height:1;">${emoji}</div>
        <div style="position:absolute;bottom:0;left:50%;transform:translateX(-50%);width:8px;height:4px;background:rgba(0,0,0,0.12);border-radius:50%;filter:blur(2px);"></div>
      </div>`,
    iconSize: [36, 44], iconAnchor: [18, 44], popupAnchor: [0, -48],
  });
};

const MapBoundsFetcher = ({ fetchIssues }) => {
  const map = useMap();
  useEffect(() => {
    const update = () => {
      const b = map.getBounds();
      fetchIssues({ neLng: b.getNorthEast().lng, neLat: b.getNorthEast().lat, swLng: b.getSouthWest().lng, swLat: b.getSouthWest().lat });
    };
    update();
    map.on("moveend", update);
    return () => map.off("moveend", update);
  }, [map, fetchIssues]);
  return null;
};

/* ─────────────────────────────────────────────
   Global styles (map overrides + animations only)
───────────────────────────────────────────── */
const GlobalStyles = () => (
  <style>{`
    .home-map-wrap { isolation: isolate; }
    .civic-map-home { position: relative; z-index: 0; }
    .civic-map-home .leaflet-pane,
    .civic-map-home .leaflet-top,
    .civic-map-home .leaflet-bottom { z-index: 0 !important; }
    .civic-map-home .leaflet-control { z-index: 1 !important; }
    .civic-map-home .leaflet-popup-pane { z-index: 2 !important; }
    .civic-map-home .leaflet-popup-content-wrapper {
      background:#fff !important; border:1px solid #ebe8e3 !important;
      border-radius:14px !important;
      box-shadow:0 4px 6px rgba(0,0,0,0.04),0 20px 60px rgba(15,14,13,0.14) !important;
      padding:0 !important; overflow:hidden;
      font-family:'DM Sans',ui-sans-serif,system-ui,sans-serif !important;
    }
    .civic-map-home .leaflet-popup-content { margin:0 !important; width:190px !important; }
    .civic-map-home .leaflet-popup-tip { background:#fff !important; }
    .civic-map-home .leaflet-popup-close-button {
      color:#c4bfb8 !important; font-size:16px !important;
      top:8px !important; right:10px !important; z-index:10; font-weight:400 !important;
    }
    .civic-map-home .leaflet-popup-close-button:hover { color:#0f0e0d !important; }
    .civic-map-home .leaflet-attribution-flag { display:none !important; }
    .civic-map-home .leaflet-control-attribution {
      background:rgba(255,255,255,0.85) !important; color:#c4bfb8 !important;
      font-size:10px !important; border-radius:6px 0 0 0 !important;
    }

    @keyframes hero-fade-up {
      from { opacity:0; transform:translateY(16px); }
      to   { opacity:1; transform:translateY(0); }
    }
    .hero-fade { opacity:0; animation:hero-fade-up 0.65s ease forwards; }
    .hero-fade-1 { animation-delay:0.04s; }
    .hero-fade-2 { animation-delay:0.14s; }
    .hero-fade-3 { animation-delay:0.26s; }
    .hero-fade-4 { animation-delay:0.38s; }
    .hero-fade-5 { animation-delay:0.50s; }

    .feat-pill {
      display:inline-flex; align-items:center; gap:8px;
      padding:8px 16px; border-radius:999px;
      border:1px solid #e8e5e0; background:#f9f9f8;
      font-size:12px; font-weight:500; color:#4a4540;
      cursor:default;
      transition:border-color 0.15s, box-shadow 0.15s, transform 0.15s;
    }
    .feat-pill:hover {
      border-color:#c8c4be;
      box-shadow:0 3px 12px rgba(15,14,13,0.07);
      transform:translateY(-1px);
    }

    @keyframes wim-line-grow { from { transform:scaleX(0); } to { transform:scaleX(1); } }
    .wim-stat { transition:opacity 0.2s; }
    .wim-stat:hover { opacity:0.7; }
    .wim-pill { transition:background 0.18s, color 0.18s; cursor:default; }
    .wim-pill:hover { background:#0f0e0d !important; color:#fff !important; }

    @keyframes wim-ticker {
      from { transform:translateX(0); }
      to   { transform:translateX(-50%); }
    }
    .wim-ticker-inner {
      display:flex; white-space:nowrap;
      animation:wim-ticker 28s linear infinite;
      width:max-content;
    }
  `}</style>
);

/* ─────────────────────────────────────────────
   Live issues hook
───────────────────────────────────────────── */
const useLiveIssues = () => {
  const [issues, setIssues] = useState([]);
  const { socket } = useSocket();
  const API_URL = import.meta.env.VITE_API_URL || "http://localhost:5000/api";

  const fetchIssues = useCallback(async (bounds) => {
    try {
      const res = await axios.get(`${API_URL}/issues/bounds`, { params: bounds });
      setIssues(res.data);
    } catch (err) { console.error("Error fetching issues:", err); }
  }, [API_URL]);

  useEffect(() => {
    if (!socket) return;
    const onNew = (issue) => {
      if (!issue?.location?.coordinates?.length) return;
      setIssues(prev => prev.some(i => String(i._id) === String(issue._id)) ? prev : [issue, ...prev]);
    };
    const onUpdated = ({ issueId, status }) => {
      setIssues(prev => prev.map(i => String(i._id) === String(issueId) ? { ...i, status } : i));
    };
    socket.on("new_issue_reported", onNew);
    socket.on("issue_updated", onUpdated);
    return () => { socket.off("new_issue_reported", onNew); socket.off("issue_updated", onUpdated); };
  }, [socket]);

  return { issues, fetchIssues };
};

/* ─────────────────────────────────────────────
   Progress bar
───────────────────────────────────────────── */
const ProgressBar = ({ issues }) => {
  const total = issues.length;
  const resolved = issues.filter(i => i.status === "resolved" || i.status === "closed").length;
  const pct = total > 0 ? Math.round((resolved / total) * 100) : 0;
  return (
    <div className="w-full">
      <div className="flex items-baseline justify-between mb-2.5">
        <span className="text-[9px] font-bold uppercase tracking-[0.18em] text-gray-400">Resolved</span>
        <span className="text-xs font-black text-gray-900 tabular-nums">{pct}%</span>
      </div>
      <div className="w-full bg-gray-100 rounded-full overflow-hidden h-2.5">
        <div
          className="h-full bg-emerald-400 rounded-full transition-all duration-700"
          style={{ width: `${Math.max(pct, pct > 0 ? 8 : 0)}%` }}
        />
      </div>
      <div className="flex justify-between mt-2">
        <span className="text-[9px] text-gray-300 tabular-nums">{resolved} fixed</span>
        <span className="text-[9px] text-gray-300 tabular-nums">{total} total</span>
      </div>
    </div>
  );
};

/* ─────────────────────────────────────────────
   Map preview
───────────────────────────────────────────── */
const HomeMapPreview = ({ issues, fetchIssues }) => {
  const navigate = useNavigate();
  return (
    <div className="home-map-wrap rounded-2xl border border-[#ebe8e3] overflow-hidden relative bg-white">
      <MapContainer
        center={[PRAYAGRAJ_CENTER.lat, PRAYAGRAJ_CENTER.lng]}
        zoom={13} minZoom={11}
        maxBounds={PRAYAGRAJ_MAX_BOUNDS} maxBoundsViscosity={1.0}
        scrollWheelZoom={false} zoomControl={false} dragging={true}
        style={{ height: 420, width: "100%" }}
        className="civic-map-home"
      >
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
          url="https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png"
        />
        <MapBoundsFetcher fetchIssues={fetchIssues} />
        {issues.map((issue) => {
          const color = categoryColors[issue.category] || "#64748b";
          return (
            <Marker
              key={issue._id}
              position={[issue.location.coordinates[1], issue.location.coordinates[0]]}
              icon={createCategoryIcon(color, issue.category)}
            >
              <Popup>
                <div style={{ fontFamily: "'DM Sans',ui-sans-serif,system-ui,sans-serif", padding: "12px 14px", minWidth: 180 }}>
                  <div style={{ display:"flex", alignItems:"center", gap:5, marginBottom:7 }}>
                    <span style={{ width:6, height:6, borderRadius:"50%", background:color, flexShrink:0 }} />
                    <span style={{ fontSize:10, fontWeight:700, color, letterSpacing:"0.08em", textTransform:"uppercase" }}>
                      {categoryLabels[issue.category] || issue.category}
                    </span>
                  </div>
                  <p style={{ fontSize:12.5, fontWeight:600, color:"#0f0e0d", margin:"0 0 8px", lineHeight:1.4, letterSpacing:"-0.01em" }}>
                    {issue.title}
                  </p>
                  <div style={{ display:"flex", alignItems:"center", justifyContent:"space-between" }}>
                    <span style={{ fontSize:10, fontWeight:600, color:"#6b6560", background:"#f5f2ed", padding:"2px 8px", borderRadius:6, textTransform:"capitalize" }}>
                      {issue.status}
                    </span>
                    <div style={{ display:"flex", alignItems:"center", gap:8 }}>
                      {issue.upvoteCount > 0 && (
                        <span style={{ fontSize:10, color:"#c4bfb8", fontWeight:500 }}>▲ {issue.upvoteCount}</span>
                      )}
                      <button
                        onClick={() => navigate(`/issue/${issue._id}`)}
                        style={{
                          fontSize:10, fontWeight:600, color:"#0f0e0d",
                          background:"none", border:"none", cursor:"pointer",
                          padding:0, display:"flex", alignItems:"center", gap:2,
                          fontFamily:"inherit",
                        }}
                      >
                        View →
                      </button>
                    </div>
                  </div>
                </div>
              </Popup>
            </Marker>
          );
        })}
      </MapContainer>
    </div>
  );
};

/* ─────────────────────────────────────────────
   Main component
───────────────────────────────────────────── */
const Home = () => {
  const { issues, fetchIssues } = useLiveIssues();
  useEffect(() => { document.title = "CivicLink - Report Civic Issues"; }, []);

  return (
    <div className="min-h-screen bg-[#f9f9f8]">
      <GlobalStyles />

      {/* ── HERO ── */}
      <section className="relative overflow-hidden bg-[#f9f9f8] pb-10 sm:pb-14">

        {/* Grid background */}
        <div
          className="pointer-events-none absolute inset-0 opacity-[0.045]"
          style={{
            backgroundImage: "linear-gradient(#111 1px,transparent 1px),linear-gradient(90deg,#111 1px,transparent 1px)",
            backgroundSize: "48px 48px",
          }}
        />

        {/* Centered content */}
        <div className="relative max-w-[760px] mx-auto px-5 sm:px-6 pt-20 sm:pt-24 md:pt-28 pb-8 text-center">

          {/* Live badge */}
          <div className="hero-fade hero-fade-1 mb-5 sm:mb-6">
            <span className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full border border-[#e0ddd6] bg-white text-[11px] font-semibold text-[#9b9690] tracking-[0.04em]">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 shadow-[0_0_0_3px_rgba(52,211,153,0.2)] flex-shrink-0" />
              Live · Prayagraj
            </span>
          </div>

          {/* Eyebrow */}
          <div className="hero-fade hero-fade-2 mb-4 sm:mb-5">
            <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#f0eeeb] text-[11px] font-semibold text-[#9b9690] uppercase tracking-[0.16em]">
              Report Civic Issues
            </span>
          </div>

          {/* Headline */}
          <h1 className="hero-fade hero-fade-3 text-[2.2rem] xs:text-[2.6rem] sm:text-5xl md:text-6xl lg:text-[4.2rem] font-black tracking-[-0.045em] leading-[1.01] text-[#0f0e0d] mb-4 sm:mb-5">
            Every citizen.
            <br />
            Every problem.
            <br />
            <span className="text-[#c8c4be] font-light italic">Every solution.</span>
          </h1>

          {/* Subtext */}
          <p className="hero-fade hero-fade-4 text-sm sm:text-[15px] leading-relaxed text-[#9b9690] max-w-[480px] mx-auto mb-6 sm:mb-7">
            CivicLink empowers citizens to report public issues, track their progress,
            and collaborate with local authorities to build better communities.
          </p>

          {/* CTAs */}
          <div className="hero-fade hero-fade-5 flex flex-wrap items-center justify-center gap-2.5 mb-8 sm:mb-10">
            <Link
              to="/map"
              className="inline-flex items-center gap-2 px-5 py-2.5 sm:px-6 sm:py-3 bg-[#0f0e0d] text-white text-[13px] font-semibold rounded-[10px] border border-[#0f0e0d] hover:bg-[#2d2926] hover:shadow-[0_6px_20px_rgba(0,0,0,0.18)] hover:-translate-y-px transition-all duration-150"
            >
              Explore Issues <FiArrowRight size={13} />
            </Link>
            <Link
              to="/report"
              className="inline-flex items-center gap-2 px-5 py-2.5 sm:px-6 sm:py-3 bg-white text-[#6b6560] text-[13px] font-medium rounded-[10px] border border-[#e8e5e0] hover:border-[#c8c4be] hover:text-[#0f0e0d] transition-all duration-150"
            >
              Report an Issue
            </Link>
          </div>

          {/* Feature pills — inline, no card wrapper */}
          <div className="hero-fade hero-fade-5 flex flex-wrap justify-center gap-2 sm:gap-2.5">
            {FEAT_PILLS.map(({ Icon, label, color, bg }) => (
              <div key={label} className="feat-pill">
                <div style={{ width: 22, height: 22, borderRadius: "50%", background: bg, display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
                  <Icon size={11} color={color} />
                </div>
                {label}
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── LIVE MAP PREVIEW ── */}
      <section className="bg-[#f9f9f8] py-6 sm:py-8 px-4 sm:px-6">
        <div className="max-w-5xl mx-auto">

          {/* Header row */}
          <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-3 sm:gap-4 mb-4">
            <div>
              <div className="flex items-center gap-2 mb-1.5">
                <span className="relative flex h-1.5 w-1.5">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
                  <span className="relative inline-flex rounded-full h-1.5 w-1.5 bg-emerald-400" />
                </span>
                <span className="text-[9px] font-bold uppercase tracking-[0.28em] text-gray-400">Live · Prayagraj</span>
              </div>
              <h2 className="text-lg sm:text-xl font-black text-gray-900 leading-tight tracking-tight mb-1">
                Your city. Mapped live.
              </h2>
              <p className="text-[11px] text-gray-400 leading-relaxed">
                Every pin is a real problem. Reported by a citizen. Tracked till it's fixed.
              </p>
            </div>
            <div className="w-full sm:w-40 flex-shrink-0">
              <ProgressBar issues={issues} />
            </div>
          </div>

          <HomeMapPreview issues={issues} fetchIssues={fetchIssues} />
        </div>
      </section>

      {/* ── WHY IT MATTERS ── */}
      <section className="bg-[#f9f9f8] py-10 sm:py-14 md:py-16 px-4 sm:px-6">
        <div className="max-w-5xl mx-auto">

          {/* Label */}
          <p className="text-[10px] font-bold uppercase tracking-[0.22em] text-[#b0aca6] mb-10 sm:mb-12 md:mb-14">
            Why it matters
          </p>

          {/* Two-column → single column on mobile */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-10 md:gap-20 items-start">

            {/* Left */}
            <div>
              <h2 className="text-[2rem] sm:text-[2.4rem] md:text-[2.8rem] lg:text-[3.2rem] font-black tracking-[-0.03em] leading-[1.06] text-[#0f0e0d] mb-7 sm:mb-8">
                Cities improve<br />
                when citizens<br />
                <span className="text-[#c8c4be]">speak up.</span>
              </h2>
              <div
                className="w-10 h-0.5 bg-[#0f0e0d] mb-6 sm:mb-7"
                style={{ transformOrigin: "left", animation: "wim-line-grow 0.6s ease forwards" }}
              />
              <p className="text-[14px] sm:text-[15px] leading-[1.75] text-[#6b6560] max-w-sm">
                Civic change doesn't start in council chambers — it starts
                with one citizen who decided to speak up. CivicLink gives
                everyone the tools to be heard and to see their community
                improve in real time.
              </p>
            </div>

            {/* Right — steps */}
            <div>
              {WIM_STEPS.map((step, i) => (
                <div
                  key={i}
                  className={`wim-stat grid gap-x-5 py-5 sm:py-6 ${i < 2 ? "border-b border-[#f0eeeb]" : ""}`}
                  style={{ gridTemplateColumns: "auto 1fr" }}
                >
                  <span className="text-[10px] font-bold text-[#d4d0cb] tracking-[0.1em] tabular-nums pt-0.5">
                    {step.n}
                  </span>
                  <div>
                    <p className="text-base sm:text-[17px] font-bold text-[#0f0e0d] tracking-[-0.02em] leading-tight mb-1.5">
                      {step.title}
                    </p>
                    <div className="w-5 h-px bg-[#e8e5e0] mb-2" />
                    <p className="text-[13px] text-[#9b9690] leading-relaxed">
                      {step.body}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>

        </div>

        {/* Marquee ticker */}
         <div className="max-w-5xl mx-auto mt-12 sm:mt-16 border-t border-[#f0eeeb] overflow-hidden py-3.5">
          <div className="wim-ticker-inner">
            {Array(2).fill(null).map((_, outerIdx) => (
              <span key={outerIdx} className="inline-flex items-center">
                {["Every pothole reported","Every streetlight fixed","Every complaint tracked","Every citizen heard","Every city made better"].map((text, i) => (
                  <React.Fragment key={i}>
                    <span className="text-[11px] font-semibold text-[#c4bfb8] uppercase tracking-[0.1em] px-5 sm:px-6">
                      {text}
                    </span>
                    <span className="w-1 h-1 rounded-full bg-[#dedad5] flex-shrink-0 inline-block" />
                  </React.Fragment>
                ))}
              </span>
            ))}
          </div>
        </div>
        <div className="max-w-5xl mx-auto border-b border-[#f0eeeb]" />
      </section>

      {/* ── CTA ── */}
      <section className="bg-[#f9f9f8] py-4 px-4 sm:px-6">
        <div className="max-w-5xl mx-auto pt-10">
          <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-8 md:gap-10">

            <div className="flex flex-col gap-3 max-w-sm">
              <span className="inline-flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-[0.18em] text-gray-400">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
                Get involved
              </span>
              <h2 className="text-3xl sm:text-4xl font-black text-gray-900 tracking-tight leading-[1.1]">
                Help improve<br />your city.
              </h2>
              <p className="text-sm text-gray-500 leading-relaxed">
                Report issues to help authorities resolve them faster.
              </p>
            </div>

            <div className="flex flex-col items-start md:items-end gap-4">
              <Link
                to="/register"
                className="inline-flex items-center gap-2 px-6 py-3.5 bg-gray-900 text-white text-sm font-bold rounded-xl hover:bg-gray-800 transition-all duration-150 hover:-translate-y-px hover:shadow-[0_8px_24px_rgba(0,0,0,0.2)]"
              >
                Get Started <FiArrowRight size={14} />
              </Link>
              <Link
                to="/map"
                className="inline-flex items-center gap-1.5 text-gray-400 text-xs font-medium hover:text-gray-700 transition-colors duration-150 group"
              >
                Browse community issues
                <FiArrowUpRight size={11} className="group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-transform duration-150" />
              </Link>
            </div>

          </div>
        </div>
      </section>

    </div>
  );
};

export default Home;