// pages/MapView.jsx
import React, { useState, useEffect, useCallback, useMemo } from "react";
import {
  MapContainer, TileLayer, Marker, useMapEvents,
  useMap, ZoomControl, Circle,
} from "react-leaflet";
import MarkerClusterGroup from "react-leaflet-cluster";
import { GeoSearchControl, OpenStreetMapProvider } from "leaflet-geosearch";
import "leaflet-geosearch/dist/geosearch.css";
import { useNavigate } from "react-router-dom";
import L from "leaflet";
import axios from "axios";
import { PRAYAGRAJ_BOUNDS, PRAYAGRAJ_CENTER, calculateDistance } from "../utils/location";
import { useSocket } from "../context/SocketContext";
import MapSidePanel from "../components/Layout/MapSidePanel";
import { FiNavigation, FiX } from "react-icons/fi";

// ─── Constants ────────────────────────────────────────────────────────────────

const PRAYAGRAJ_MAX_BOUNDS = [
  [PRAYAGRAJ_BOUNDS.minLat - 0.05, PRAYAGRAJ_BOUNDS.minLng - 0.05],
  [PRAYAGRAJ_BOUNDS.maxLat + 0.05, PRAYAGRAJ_BOUNDS.maxLng + 0.05],
];

const F = "'DM Sans', sans-serif";
const NEAR_ME_RADIUS_KM = 2;

const categoryColors = {
  pothole:      "#ef4444",
  garbage:      "#22c55e",
  streetlight:  "#f59e0b",
  waterlogging: "#3b82f6",
  encroachment: "#a855f7",
  other:        "#64748b",
};

const categoryLabels = {
  pothole:      "Pothole",
  garbage:      "Garbage",
  streetlight:  "Streetlight",
  waterlogging: "Waterlogging",
  encroachment: "Encroachment",
  other:        "Other",
};

const categoryEmojis = {
  pothole:      "🕳️",
  garbage:      "🗑️",
  streetlight:  "💡",
  waterlogging: "💧",
  encroachment: "🚧",
  other:        "📍",
};

const STATUS_OPTIONS = ["reported", "in-progress", "resolved"];

const statusColors = {
  reported:      "#f59e0b",
  "in-progress": "#3b82f6",
  resolved:      "#22c55e",
};

// ─── Icons ────────────────────────────────────────────────────────────────────

const createCategoryIcon = (color, category) => {
  const emoji = categoryEmojis[category] || "📍";
  return new L.DivIcon({
    className: "",
    html: `
      <style>
        @keyframes markerPulse {
          0%   { transform: translate(-50%, -60%) scale(0.8); opacity: 0.7; }
          70%  { transform: translate(-50%, -60%) scale(2.4); opacity: 0; }
          100% { transform: translate(-50%, -60%) scale(2.4); opacity: 0; }
        }
      </style>
      <div style="position:relative;width:36px;height:44px;">
        <div style="position:absolute;top:50%;left:50%;width:36px;height:36px;border-radius:50%;background:${color}30;animation:markerPulse 2.4s ease-out infinite;"></div>
        <div style="position:absolute;top:0;left:50%;transform:translateX(-50%) rotate(-45deg);width:32px;height:32px;border-radius:50% 50% 50% 0;background:${color};box-shadow:0 4px 14px ${color}60,0 2px 4px rgba(0,0,0,0.15);"></div>
        <div style="position:absolute;top:4px;left:50%;transform:translateX(-50%);width:24px;height:24px;border-radius:50%;background:white;display:flex;align-items:center;justify-content:center;font-size:12px;line-height:1;">${emoji}</div>
        <div style="position:absolute;bottom:0;left:50%;transform:translateX(-50%);width:8px;height:4px;background:rgba(0,0,0,0.12);border-radius:50%;filter:blur(2px);"></div>
      </div>`,
    iconSize: [36, 44],
    iconAnchor: [18, 44],
    popupAnchor: [0, -48],
  });
};

const SelectedIcon = new L.DivIcon({
  className: "",
  html: `
    <div style="position:relative;width:36px;height:44px;">
      <div style="position:absolute;top:0;left:50%;transform:translateX(-50%) rotate(-45deg);width:32px;height:32px;border-radius:50% 50% 50% 0;background:#334155;box-shadow:0 4px 14px rgba(51,65,85,0.4);"></div>
      <div style="position:absolute;top:4px;left:50%;transform:translateX(-50%);width:24px;height:24px;border-radius:50%;background:white;display:flex;align-items:center;justify-content:center;font-size:13px;">📌</div>
      <div style="position:absolute;bottom:0;left:50%;transform:translateX(-50%);width:8px;height:4px;background:rgba(0,0,0,0.12);border-radius:50%;filter:blur(2px);"></div>
    </div>`,
  iconSize: [36, 44],
  iconAnchor: [18, 44],
  popupAnchor: [0, -48],
});

const UserLocationIcon = new L.DivIcon({
  className: "",
  html: `
    <style>
      @keyframes userPulse {
        0%   { transform: translate(-50%,-50%) scale(1); opacity: 0.6; }
        100% { transform: translate(-50%,-50%) scale(2.5); opacity: 0; }
      }
    </style>
    <div style="position:relative;width:20px;height:20px;">
      <div style="position:absolute;top:50%;left:50%;width:20px;height:20px;border-radius:50%;background:#3b82f620;animation:userPulse 1.8s ease-out infinite;"></div>
      <div style="position:absolute;top:50%;left:50%;transform:translate(-50%,-50%);width:14px;height:14px;border-radius:50%;background:#3b82f6;border:2.5px solid #fff;box-shadow:0 2px 8px #3b82f660;"></div>
    </div>`,
  iconSize: [20, 20],
  iconAnchor: [10, 10],
});

// ─── Map sub-components ────────────────────────────────────────────────────────

const LocationMarker = ({ setPosition, reportMode }) => {
  useMapEvents({
    click(e) { if (reportMode) setPosition(e.latlng); },
  });
  return null;
};

// ★ CHANGE 3 — debounce fetchIssues by 300ms to prevent rapid API calls on pan/zoom
const MapBoundsFetcher = ({ fetchIssues }) => {
  const map = useMap();
  useEffect(() => {
    let timeout;
    const updateBounds = () => {
      clearTimeout(timeout);
      timeout = setTimeout(() => {
        const b = map.getBounds();
        fetchIssues({
          neLng: b.getNorthEast().lng, neLat: b.getNorthEast().lat,
          swLng: b.getSouthWest().lng, swLat: b.getSouthWest().lat,
        });
      }, 300);
    };
    updateBounds();
    map.on("moveend", updateBounds);
    return () => {
      map.off("moveend", updateBounds);
      clearTimeout(timeout); // prevent memory leak on unmount
    };
  }, [map, fetchIssues]);
  return null;
};

const BoundsEnforcer = ({ setIsOutOfBounds }) => {
  const map = useMap();
  useEffect(() => {
    map.setMaxBounds(PRAYAGRAJ_MAX_BOUNDS);
    map.setMinZoom(11);
    let hideTimeout;
    const checkBounds = () => {
      const c = map.getCenter();
      const out =
        c.lat < PRAYAGRAJ_BOUNDS.minLat || c.lat > PRAYAGRAJ_BOUNDS.maxLat ||
        c.lng < PRAYAGRAJ_BOUNDS.minLng || c.lng > PRAYAGRAJ_BOUNDS.maxLng;
      setIsOutOfBounds(out);
      if (hideTimeout) clearTimeout(hideTimeout);
      if (out) hideTimeout = setTimeout(() => setIsOutOfBounds(false), 3000);
    };
    checkBounds();
    map.on("moveend", checkBounds);
    return () => { map.off("moveend", checkBounds); if (hideTimeout) clearTimeout(hideTimeout); };
  }, [map, setIsOutOfBounds]);
  return null;
};

const FlyToLocation = ({ target }) => {
  const map = useMap();
  useEffect(() => {
    if (target) map.flyTo([target.lat, target.lng], 16, { duration: 1.4 });
  }, [target, map]);
  return null;
};

const GeoSearchField = ({ onResult }) => {
  const map = useMap();
  useEffect(() => {
    const provider = new OpenStreetMapProvider({
      params: {
        countrycodes: "in",
        viewbox: "81.50,25.20,82.20,25.75",
        bounded: 0,
        addressdetails: 1,
        limit: 7,
      },
    });
    const searchControl = new GeoSearchControl({
      provider,
      style: "bar",
      position: "topleft",
      showMarker: false,
      showPopup: false,
      autoClose: true,
      retainZoomLevel: false,
      animateZoom: true,
      keepResult: true,
      maxMarkers: 1,
      searchLabel: "Search locality, road, landmark…",
      notFoundMessage: "No results found. Try a different name.",
      messageHideDelay: 3000,
      zoomLevel: 16,
    });
    map.addControl(searchControl);
    map.on("geosearch/showlocation", (e) => {
      onResult({ lat: e.location.y, lng: e.location.x });
    });
    return () => { map.removeControl(searchControl); };
  }, [map, onResult]);
  return null;
};

// ─── Main Component ────────────────────────────────────────────────────────────

const MapView = () => {
  const [position,       setPosition]       = useState(null);
  const [issues,         setIssues]         = useState([]);
  const [activeCategory, setActiveCategory] = useState(null);
  const [activeStatus,   setActiveStatus]   = useState(null);
  const [isOutOfBounds,  setIsOutOfBounds]  = useState(false);
  const [selectedIssue,  setSelectedIssue]  = useState(null);
  const [userLocation,   setUserLocation]   = useState(null);
  const [nearMeActive,   setNearMeActive]   = useState(false);
  const [nearMeLoading,  setNearMeLoading]  = useState(false);
  const [reportMode,     setReportMode]     = useState(false);
  const [flyTarget,      setFlyTarget]      = useState(null);

  const navigate   = useNavigate();
  const { socket } = useSocket();
  const API_URL    = import.meta.env.VITE_API_URL || "http://localhost:5000/api";

  useEffect(() => { document.title = "CivicLink - Map of Civic Issues"; }, []);

  const fetchIssues = useCallback(async (bounds) => {
    try {
      const res = await axios.get(`${API_URL}/issues/bounds`, { params: bounds });
      setIssues(res.data);
    } catch (err) { console.error("Error fetching issues:", err); }
  }, [API_URL]);

  useEffect(() => {
    if (!socket) return;
    const onNewIssue = (issue) => {
      if (!issue?.location?.coordinates?.length) return;
      setIssues((prev) => {
        if (prev.some((i) => String(i._id) === String(issue._id))) return prev;
        return [issue, ...prev];
      });
    };
    // ★ CHANGE 2 — skip object creation when status hasn't actually changed
    const onIssueUpdated = ({ issueId, status }) => {
      setIssues(prev => prev.map(i => {
        if (String(i._id) !== String(issueId)) return i;
        if (i.status === status) return i;
        return { ...i, status };
      }));
      setSelectedIssue((prev) => prev && String(prev._id) === String(issueId) ? { ...prev, status } : prev);
    };
    socket.on("new_issue_reported", onNewIssue);
    socket.on("issue_updated",      onIssueUpdated);
    return () => { socket.off("new_issue_reported", onNewIssue); socket.off("issue_updated", onIssueUpdated); };
  }, [socket]);

  // ★ CHANGE 1 — memoize filter pipeline; only recomputes when inputs change
  const filteredIssues = useMemo(() => issues.filter((issue) => {
    if (activeCategory && issue.category !== activeCategory) return false;
    if (activeStatus   && issue.status   !== activeStatus)   return false;
    if (nearMeActive && userLocation) {
      const dist = calculateDistance(
        userLocation.lat, userLocation.lng,
        issue.location.coordinates[1], issue.location.coordinates[0]
      );
      if (dist > NEAR_ME_RADIUS_KM) return false;
    }
    return true;
  }), [issues, activeCategory, activeStatus, nearMeActive, userLocation]);

  const handleNearMe = () => {
    if (nearMeActive) { setNearMeActive(false); setUserLocation(null); return; }
    setNearMeLoading(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const loc = { lat: pos.coords.latitude, lng: pos.coords.longitude };
        setUserLocation(loc); setFlyTarget(loc);
        setNearMeActive(true); setNearMeLoading(false);
      },
      () => { alert("Location access denied."); setNearMeLoading(false); },
      { enableHighAccuracy: true, timeout: 10000 }
    );
  };

  const handleReportHere = () => {
    if (!position) return;
    navigate("/report", { state: { lat: position.lat, lng: position.lng } });
  };

  const handleSearchResult = useCallback((loc) => { setFlyTarget(loc); }, []);

  const activeFilterCount = [activeCategory, activeStatus, nearMeActive].filter(Boolean).length;

  return (
    <div style={{ minHeight: "100vh", background: "#f9f9f8", paddingTop: 88, fontFamily: F }}>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=DM+Sans:ital,opsz,wght@0,9..40,300;0,9..40,400;0,9..40,500;0,9..40,600;0,9..40,700&display=swap');

        .civic-map { position: relative; z-index: 0; }
        .civic-map .leaflet-pane,
        .civic-map .leaflet-top,
        .civic-map .leaflet-bottom { z-index: 0 !important; }
        .civic-map .leaflet-control { z-index: 1 !important; }
        .civic-map .leaflet-bottom.leaflet-right { z-index: 1 !important; }

        .leaflet-control-zoom {
          border: 1px solid #ebe8e3 !important;
          border-radius: 10px !important; overflow: hidden;
          box-shadow: 0 2px 8px rgba(0,0,0,0.06) !important;
        }
        .leaflet-control-zoom a {
          background: rgba(255,255,255,0.95) !important; color: #9ca3af !important;
          border: none !important; border-bottom: 1px solid #f5f2ed !important;
          width: 32px !important; height: 32px !important;
          line-height: 32px !important; font-size: 16px !important; transition: all 0.15s !important;
        }
        .leaflet-control-zoom a:hover { background: #fafaf8 !important; color: #0f0e0d !important; }
        .leaflet-control-zoom-out { border-bottom: none !important; }
        .leaflet-attribution-flag { display: none !important; }
        .leaflet-control-attribution {
          background: rgba(255,255,255,0.85) !important; color: #c4bfb8 !important;
          font-size: 10px !important; border-radius: 6px 0 0 0 !important;
        }
        .leaflet-control-attribution a { color: #9ca3af !important; }

        /* ── GeoSearch ── */
        .leaflet-control-geosearch {
          font-family: 'DM Sans', sans-serif !important;
          width: 260px !important;
          margin-left: 10px !important;
          margin-top: 10px !important;
        }
        .leaflet-control-geosearch form {
          border: 1px solid #e5e0d8 !important;
          border-radius: 10px !important;
          box-shadow: 0 2px 12px rgba(0,0,0,0.08) !important;
          overflow: hidden !important;
          background: rgba(255,255,255,0.97) !important;
          backdrop-filter: blur(8px) !important;
        }
        .leaflet-control-geosearch form input {
          font-family: 'DM Sans', sans-serif !important;
          font-size: 12px !important; color: #0f0e0d !important;
          padding: 0 12px !important; height: 38px !important;
          border: none !important; outline: none !important;
          background: transparent !important; width: 100% !important;
          cursor: text !important; box-sizing: border-box !important;
          pointer-events: auto !important;
        }
        .leaflet-control-geosearch form input::placeholder {
          color: #b0aaa3 !important; font-size: 11px !important;
        }
        .leaflet-control-geosearch .reset {
          color: #c4bfb8 !important; line-height: 38px !important;
          padding-right: 10px !important; font-size: 15px !important;
          cursor: pointer !important; transition: color 0.12s !important;
        }
        .leaflet-control-geosearch .reset:hover { color: #6b6560 !important; }
        .leaflet-control-geosearch .results {
          border: 1px solid #e5e0d8 !important;
          border-radius: 10px !important;
          box-shadow: 0 8px 24px rgba(0,0,0,0.12) !important;
          margin-top: 5px !important; font-size: 11.5px !important;
          overflow: hidden !important; background: #fff !important;
          width: 260px !important; max-height: 220px !important;
          overflow-y: auto !important;
        }
        .leaflet-control-geosearch .results > * {
          padding: 9px 12px !important;
          border-bottom: 1px solid #f5f2ed !important;
          cursor: pointer !important; color: #0f0e0d !important;
          font-family: 'DM Sans', sans-serif !important;
          line-height: 1.4 !important; transition: background 0.1s !important;
        }
        .leaflet-control-geosearch .results > *:hover { background: #fafaf8 !important; }
        .leaflet-control-geosearch .results > *:last-child { border-bottom: none !important; }
        .leaflet-control-geosearch .results > *.active { background: #f5f2ed !important; }

        /* ── Cluster ── */
        .marker-cluster-custom {
          background: rgba(255,255,255,0.95); border: 2px solid #e5e0d8;
          border-radius: 50%; display: flex; align-items: center; justify-content: center;
          font-family: 'DM Sans', sans-serif; font-size: 12px; font-weight: 700;
          color: #0f0e0d; box-shadow: 0 2px 8px rgba(0,0,0,0.10);
        }

        /* ── Filter bar ── */
        .mv-filter-bar {
          display: flex; align-items: center; gap: 3px;
          overflow-x: auto; -webkit-overflow-scrolling: touch; scrollbar-width: none;
        }
        .mv-filter-bar::-webkit-scrollbar { display: none; }
        .mv-filter-btn:hover { background: #f0ede8 !important; color: #0f0e0d !important; }

        @keyframes slideDown {
          from { transform: translateY(-8px); opacity: 0; }
          to   { transform: translateY(0);    opacity: 1; }
        }
        .report-banner { animation: slideDown 0.2s ease; }

        /* ── Responsive ── */
        @media (max-width: 900px) {
          .mv-outer-pad { padding: 0 20px 48px !important; }
          .mv-header h1 { font-size: 24px !important; }
        }

        @media (max-width: 640px) {
          .mv-outer-pad { padding: 0 12px 40px !important; }
          .mv-header { flex-direction: column !important; align-items: flex-start !important; gap: 12px !important; }
          .mv-header h1 { font-size: 20px !important; }
          .mv-header-controls { flex-wrap: wrap !important; gap: 6px !important; }
          .mv-header-controls button,
          .mv-header-controls div { font-size: 11px !important; padding: 6px 10px !important; }
          .leaflet-control-geosearch { width: 160px !important; }
          .leaflet-control-geosearch .results { width: 200px !important; }
          .civic-map { height: 55vh !important; }
        }

        @media (max-width: 400px) {
          .mv-outer-pad { padding: 0 8px 32px !important; }
          .mv-header h1 { font-size: 18px !important; }
          .mv-header-controls button,
          .mv-header-controls div { font-size: 10px !important; padding: 5px 8px !important; }
          .leaflet-control-geosearch { width: 130px !important; }
          .leaflet-control-geosearch .results { width: 170px !important; }
          .civic-map { height: 50vh !important; }
          .mv-filter-label { display: none !important; }
        }
      `}</style>

      <div className="mv-outer-pad" style={{ maxWidth: 1200, margin: "0 auto", padding: "0 32px 64px" }}>

        {/* ── Header ── */}
        <div className="mv-header" style={{
          display: "flex", alignItems: "flex-end", justifyContent: "space-between",
          marginBottom: 32, paddingBottom: 28, borderBottom: "1px solid #ebe8e3",
        }}>
          <div>
            <p style={{ fontSize: 10, fontWeight: 700, letterSpacing: "0.2em", textTransform: "uppercase", color: "#c4bfb8", margin: "0 0 6px" }}>
              Live Map · Prayagraj
            </p>
            <h1 style={{ fontSize: 28, fontWeight: 700, color: "#0f0e0d", margin: 0, letterSpacing: "-0.03em", lineHeight: 1.1 }}>
              Civic Issues Map.
            </h1>
          </div>

          <div className="mv-header-controls" style={{ display: "flex", alignItems: "center", gap: 8 }}>

            {/* Near Me */}
            <button
              onClick={handleNearMe}
              disabled={nearMeLoading}
              style={{
                display: "flex", alignItems: "center", gap: 5,
                padding: "8px 13px", borderRadius: 8,
                border: `1px solid ${nearMeActive ? "#3b82f6" : "#e5e0d8"}`,
                background: nearMeActive ? "#eff6ff" : "#fff",
                color: nearMeActive ? "#1d4ed8" : "#6b6560",
                fontSize: 12, fontWeight: 600, cursor: "pointer",
                fontFamily: F, transition: "all 0.15s",
                opacity: nearMeLoading ? 0.6 : 1,
              }}
            >
              <FiNavigation size={12} />
              {nearMeLoading ? "Locating…" : nearMeActive ? "Near Me ✓" : "Near Me"}
            </button>

            {/* Report Here */}
            <button
              onClick={() => { setReportMode(r => !r); setPosition(null); }}
              style={{
                display: "flex", alignItems: "center", gap: 5,
                padding: "8px 13px", borderRadius: 8,
                border: `1px solid ${reportMode ? "#f59e0b" : "#e5e0d8"}`,
                background: reportMode ? "#fffbeb" : "#fff",
                color: reportMode ? "#92400e" : "#6b6560",
                fontSize: 12, fontWeight: 600, cursor: "pointer",
                fontFamily: F, transition: "all 0.15s",
              }}
            >
              📌 {reportMode ? "Cancel" : "Report Here"}
            </button>

            {/* Issue count */}
            <div style={{
              display: "flex", alignItems: "center", gap: 6,
              padding: "8px 14px", borderRadius: 8,
              border: "1px solid #e5e0d8", background: "#fff",
              fontSize: 12, fontWeight: 600, color: "#6b6560", fontFamily: F,
            }}>
              <span style={{ width: 6, height: 6, borderRadius: "50%", background: "#22c55e", boxShadow: "0 0 0 2px #bbf7d0", display: "inline-block" }} />
              <span style={{ color: "#0f0e0d" }}>{filteredIssues.length}</span>
              &nbsp;issues
            </div>
          </div>
        </div>

        {/* ── Map Card ── */}
        <div style={{ background: "#fff", borderRadius: 14, border: "1px solid #ebe8e3", overflow: "hidden", position: "relative" }}>

          {/* Report mode banner */}
          {reportMode && (
            <div className="report-banner" style={{
              position: "absolute", top: 0, left: 0, right: 0, zIndex: 1200,
              background: "#fffbeb", borderBottom: "1px solid #fde68a",
              padding: "10px 16px", display: "flex", alignItems: "center", gap: 10,
            }}>
              <span style={{ fontSize: 12, fontWeight: 600, color: "#92400e", fontFamily: F }}>
                📌 Click anywhere on the map to drop a pin, then click "Report Here"
              </span>
              {position && (
                <button
                  onClick={handleReportHere}
                  style={{
                    marginLeft: "auto", padding: "6px 14px", borderRadius: 7,
                    background: "#0f0e0d", color: "#fff", border: "none",
                    cursor: "pointer", fontSize: 12, fontWeight: 600, fontFamily: F,
                    display: "flex", alignItems: "center", gap: 5,
                  }}
                >
                  Report Here →
                </button>
              )}
            </div>
          )}

          {/* Out-of-bounds warning */}
          {isOutOfBounds && (
            <div style={{
              position: "absolute", top: "50%", left: "50%",
              transform: "translate(-50%, -50%)", zIndex: 1000,
              background: "#fffbeb", border: "1px solid #fde68a",
              borderRadius: 10, padding: "10px 16px",
              boxShadow: "0 4px 16px rgba(0,0,0,0.08)", pointerEvents: "none",
            }}>
              <p style={{ fontSize: 12, fontWeight: 600, color: "#92400e", margin: 0, display: "flex", alignItems: "center", gap: 6, fontFamily: F }}>
                ⚠️ You've moved outside Prayagraj. Drag back to see civic issues.
              </p>
            </div>
          )}

          {/* Coords chip */}
          {reportMode && position && (
            <div style={{
              position: "absolute", top: 54, right: 16, zIndex: 1100,
              background: "rgba(255,255,255,0.95)", backdropFilter: "blur(8px)",
              border: "1px solid #ebe8e3", borderRadius: 10, padding: "8px 12px",
              boxShadow: "0 2px 8px rgba(0,0,0,0.06)",
            }}>
              <p style={{ fontFamily: "monospace", fontSize: 11, color: "#9ca3af", lineHeight: 1.6, margin: 0 }}>
                Lat <span style={{ color: "#0f0e0d", fontWeight: 600 }}>{position.lat.toFixed(5)}</span><br />
                Lng <span style={{ color: "#0f0e0d", fontWeight: 600 }}>{position.lng.toFixed(5)}</span>
              </p>
            </div>
          )}

          {/* Map + Side Panel */}
          <div style={{ position: "relative", display: "flex" }}>
            <div style={{ flex: 1, minWidth: 0 }}>
              <MapContainer
                center={[PRAYAGRAJ_CENTER.lat, PRAYAGRAJ_CENTER.lng]}
                zoom={13} minZoom={11}
                maxBounds={PRAYAGRAJ_MAX_BOUNDS}
                maxBoundsViscosity={1.0}
                scrollWheelZoom={true}
                zoomControl={false}
                style={{ height: "clamp(320px, 65vh, 75vh)", width: "100%" }}
                className="civic-map"
              >
                <TileLayer
                  attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
                  url="https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png"
                />
                <BoundsEnforcer setIsOutOfBounds={setIsOutOfBounds} />
                <ZoomControl position="bottomright" />
                <MapBoundsFetcher fetchIssues={fetchIssues} />
                <LocationMarker setPosition={setPosition} reportMode={reportMode} />
                <GeoSearchField onResult={handleSearchResult} />
                {flyTarget && <FlyToLocation target={flyTarget} />}

                {userLocation && (
                  <>
                    <Marker position={[userLocation.lat, userLocation.lng]} icon={UserLocationIcon} />
                    <Circle
                      center={[userLocation.lat, userLocation.lng]}
                      radius={NEAR_ME_RADIUS_KM * 1000}
                      pathOptions={{ color: "#3b82f6", fillColor: "#3b82f6", fillOpacity: 0.06, weight: 1.5, dashArray: "4 4" }}
                    />
                  </>
                )}

                {reportMode && position && (
                  <Marker position={position} icon={SelectedIcon} />
                )}

                <MarkerClusterGroup
                  chunkedLoading
                  iconCreateFunction={(cluster) => {
                    const count = cluster.getChildCount();
                    const size  = count < 10 ? 36 : count < 100 ? 44 : 52;
                    return new L.DivIcon({
                      html: `<div class="marker-cluster-custom" style="width:${size}px;height:${size}px;">${count}</div>`,
                      className: "", iconSize: [size, size], iconAnchor: [size / 2, size / 2],
                    });
                  }}
                >
                  {filteredIssues.map((issue) => {
                    const color = categoryColors[issue.category] || "#64748b";
                    return (
                      <Marker
                        key={issue._id}
                        position={[issue.location.coordinates[1], issue.location.coordinates[0]]}
                        icon={createCategoryIcon(color, issue.category)}
                        eventHandlers={{ click: () => setSelectedIssue(issue) }}
                      />
                    );
                  })}
                </MarkerClusterGroup>
              </MapContainer>
            </div>

            {selectedIssue && (
              <MapSidePanel issue={selectedIssue} onClose={() => setSelectedIssue(null)} />
            )}
          </div>

          {/* ── Filter bar below map ── */}
          <div style={{ padding: "12px 16px", borderTop: "1px solid #f5f2ed", background: "#fff" }}>

            {/* Active filter pills */}
            {activeFilterCount > 0 && (
              <div style={{ display: "flex", alignItems: "center", gap: 6, marginBottom: 10 }}>
                <span style={{ fontSize: 10, color: "#c4bfb8", fontWeight: 700, letterSpacing: "0.1em", textTransform: "uppercase", fontFamily: F }}>
                  Active
                </span>
                {activeCategory && (
                  <span style={{
                    display: "inline-flex", alignItems: "center", gap: 4,
                    padding: "2px 8px", borderRadius: 20,
                    background: `${categoryColors[activeCategory]}15`, color: categoryColors[activeCategory],
                    fontSize: 10.5, fontWeight: 700,
                  }}>
                    {categoryLabels[activeCategory]}
                    <button onClick={() => setActiveCategory(null)} style={{ background: "none", border: "none", cursor: "pointer", color: "inherit", padding: 0, display: "flex" }}>
                      <FiX size={9} />
                    </button>
                  </span>
                )}
                {activeStatus && (
                  <span style={{
                    display: "inline-flex", alignItems: "center", gap: 4,
                    padding: "2px 8px", borderRadius: 20,
                    background: `${statusColors[activeStatus]}15`, color: statusColors[activeStatus],
                    fontSize: 10.5, fontWeight: 700, textTransform: "capitalize",
                  }}>
                    {activeStatus}
                    <button onClick={() => setActiveStatus(null)} style={{ background: "none", border: "none", cursor: "pointer", color: "inherit", padding: 0, display: "flex" }}>
                      <FiX size={9} />
                    </button>
                  </span>
                )}
                {nearMeActive && (
                  <span style={{
                    display: "inline-flex", alignItems: "center", gap: 4,
                    padding: "2px 8px", borderRadius: 20,
                    background: "#eff6ff", color: "#1d4ed8",
                    fontSize: 10.5, fontWeight: 700,
                  }}>
                    Near Me (2km)
                    <button onClick={() => { setNearMeActive(false); setUserLocation(null); }} style={{ background: "none", border: "none", cursor: "pointer", color: "inherit", padding: 0, display: "flex" }}>
                      <FiX size={9} />
                    </button>
                  </span>
                )}
              </div>
            )}

            <div style={{ display: "flex", flexDirection: "column", gap: 7 }}>

              {/* Category row */}
              <div className="mv-filter-bar">
                <span className="mv-filter-label" style={{ fontSize: 10, fontWeight: 700, letterSpacing: "0.14em", textTransform: "uppercase", color: "#c4bfb8", marginRight: 6, whiteSpace: "nowrap", flexShrink: 0, fontFamily: F, width: 60 }}>
                  Category
                </span>
                <button
                  onClick={() => setActiveCategory(null)}
                  className="mv-filter-btn"
                  style={{ padding: "4px 10px", borderRadius: 6, border: "none", fontSize: 11.5, fontWeight: 600, cursor: "pointer", background: !activeCategory ? "#0f0e0d" : "transparent", color: !activeCategory ? "#fff" : "#9ca3af", transition: "all 0.12s", flexShrink: 0, fontFamily: F }}
                >
                  All
                </button>
                {Object.entries(categoryColors).map(([key, color]) => (
                  <button
                    key={key}
                    onClick={() => setActiveCategory(activeCategory === key ? null : key)}
                    className="mv-filter-btn"
                    style={{ display: "flex", alignItems: "center", gap: 4, padding: "4px 10px", borderRadius: 6, border: "none", fontSize: 11.5, fontWeight: 600, cursor: "pointer", background: activeCategory === key ? `${color}15` : "transparent", color: activeCategory === key ? color : "#9ca3af", transition: "all 0.12s", whiteSpace: "nowrap", flexShrink: 0, fontFamily: F }}
                  >
                    <span style={{ width: 5, height: 5, borderRadius: "50%", background: color, display: "inline-block" }} />
                    {categoryLabels[key]}
                  </button>
                ))}
              </div>

              {/* Status row */}
              <div className="mv-filter-bar">
                <span className="mv-filter-label" style={{ fontSize: 10, fontWeight: 700, letterSpacing: "0.14em", textTransform: "uppercase", color: "#c4bfb8", marginRight: 6, whiteSpace: "nowrap", flexShrink: 0, fontFamily: F, width: 60 }}>
                  Status
                </span>
                <button
                  onClick={() => setActiveStatus(null)}
                  className="mv-filter-btn"
                  style={{ padding: "4px 10px", borderRadius: 6, border: "none", fontSize: 11.5, fontWeight: 600, cursor: "pointer", background: !activeStatus ? "#0f0e0d" : "transparent", color: !activeStatus ? "#fff" : "#9ca3af", transition: "all 0.12s", flexShrink: 0, fontFamily: F }}
                >
                  All
                </button>
                {STATUS_OPTIONS.map((s) => {
                  const color = statusColors[s];
                  return (
                    <button
                      key={s}
                      onClick={() => setActiveStatus(activeStatus === s ? null : s)}
                      className="mv-filter-btn"
                      style={{ display: "flex", alignItems: "center", gap: 4, padding: "4px 10px", borderRadius: 6, border: "none", fontSize: 11.5, fontWeight: 600, cursor: "pointer", background: activeStatus === s ? `${color}15` : "transparent", color: activeStatus === s ? color : "#9ca3af", transition: "all 0.12s", whiteSpace: "nowrap", textTransform: "capitalize", flexShrink: 0, fontFamily: F }}
                    >
                      <span style={{ width: 5, height: 5, borderRadius: "50%", background: color, display: "inline-block" }} />
                      {s}
                    </button>
                  );
                })}
              </div>

            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default MapView;