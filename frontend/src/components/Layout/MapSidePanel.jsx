// components/Layout/MapSidePanel.jsx
import React from "react";
import { useNavigate } from "react-router-dom";
import { FiX, FiArrowUpRight } from "react-icons/fi";

const F = "'DM Sans', sans-serif";

const categoryColors = {
  pothole:      { accent: "#ef4444", bg: "#fff5f5", text: "#b91c1c" },
  garbage:      { accent: "#16a34a", bg: "#f0fdf4", text: "#15803d" },
  streetlight:  { accent: "#d97706", bg: "#fffbeb", text: "#b45309" },
  waterlogging: { accent: "#2563eb", bg: "#eff6ff", text: "#1d4ed8" },
  encroachment: { accent: "#9333ea", bg: "#faf5ff", text: "#7e22ce" },
  other:        { accent: "#64748b", bg: "#f8fafc", text: "#475569" },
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

const statusConfig = {
  reported:      { bg: "#fef9ee", color: "#92400e", dot: "#f59e0b", label: "Reported"    },
  "in-progress": { bg: "#eff6ff", color: "#1e40af", dot: "#3b82f6", label: "In Progress" },
  resolved:      { bg: "#f0fdf4", color: "#166534", dot: "#22c55e", label: "Resolved"    },
};

const MapSidePanel = ({ issue, onClose }) => {
  const navigate = useNavigate();
  if (!issue) return null;

  const cat     = categoryColors[issue.category] || categoryColors.other;
  const label   = categoryLabels[issue.category] || issue.category;
  const emoji   = categoryEmojis[issue.category] || "📍";
  const status  = statusConfig[issue.status] || statusConfig["reported"];
  const hasPhoto = issue.photos?.length > 0;

  return (
    <>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=DM+Sans:wght@400;500;600;700&display=swap');

        @keyframes _in    { from{transform:translateX(100%);opacity:0} to{transform:translateX(0);opacity:1} }
        @keyframes _up    { from{transform:translateY(100%);opacity:0} to{transform:translateY(0);opacity:1} }
        @keyframes _bg    { from{opacity:0} to{opacity:1} }
        @keyframes _body  { from{transform:translateY(6px);opacity:0} to{transform:translateY(0);opacity:1} }
        @keyframes _blink { 0%,100%{opacity:1}50%{opacity:.35} }

        .msp-wrap {
          position: absolute;
          top: 0; right: 0;
          height: 100%;
          width: clamp(264px, 25vw, 304px);
          z-index: 1000;
          display: flex;
          flex-direction: column;
          padding: 12px 10px 12px 0;
          pointer-events: none;
          font-family: ${F};
          animation: _in 0.38s cubic-bezier(0.16,1,0.3,1) both;
        }

        /* The floating card */
        .msp-card {
          pointer-events: all;
          flex: 1;
          background: #ffffff;
          border-radius: 16px;
          border: 1px solid #e8e8e8;
          box-shadow:
            0 1px 2px rgba(0,0,0,0.04),
            0 4px 16px rgba(0,0,0,0.07),
            0 12px 40px rgba(0,0,0,0.05);
          display: flex;
          flex-direction: column;
          overflow: hidden;
          position: relative;
        }

        /* Accent left border stripe */
        .msp-stripe {
  display: none;
}
        /* Top row: emoji + label + close */
        .msp-topbar {
          display: flex;
          align-items: center;
          gap: 8px;
          padding: 13px 13px 10px 16px;
          flex-shrink: 0;
        }
        .msp-emoji {
          font-size: 16px;
          line-height: 1;
          flex-shrink: 0;
        }
        .msp-label {
          font-size: 10px;
          font-weight: 700;
          letter-spacing: 0.09em;
          text-transform: uppercase;
          flex: 1;
        }
        .msp-close {
          width: 24px; height: 24px;
          border-radius: 7px;
          border: 1px solid #ebebeb;
          background: #fafafa;
          color: #aaa;
          display: flex; align-items: center; justify-content: center;
          cursor: pointer; padding: 0; flex-shrink: 0;
          transition: background 0.12s, color 0.12s, transform 0.12s;
        }
        .msp-close:hover  { background: #f0f0f0; color: #444; }
        .msp-close:active { transform: scale(0.88); }

        /* Horizontal rule */
        .msp-rule { height: 1px; background: #f0f0f0; margin: 0; flex-shrink: 0; }

        /* Photo thumbnail strip */
        .msp-photo {
          flex-shrink: 0;
          overflow: hidden;
          margin: 10px 13px 0 16px;
          border-radius: 10px;
          border: 1px solid #ebebeb;
          position: relative;
        }
        .msp-photo img {
          width: 100%;
          height: 72px;
          object-fit: cover;
          display: block;
        }

        /* Body scroll */
        .msp-body {
          flex: 1;
          overflow-y: auto;
          padding: 12px 13px 0 16px;
          display: flex;
          flex-direction: column;
          gap: 10px;
          animation: _body 0.38s 0.1s cubic-bezier(0.16,1,0.3,1) both;
        }
        .msp-body::-webkit-scrollbar { width: 2px; }
        .msp-body::-webkit-scrollbar-thumb { background: #e4e4e4; border-radius: 4px; }

        .msp-title {
          font-size: 14px;
          font-weight: 700;
          color: #0f0f0f;
          margin: 0;
          line-height: 1.35;
          letter-spacing: -0.02em;
        }

        /* Status row */
        .msp-status-row {
          display: flex;
          align-items: center;
          gap: 6px;
        }
        .msp-status-pill {
          display: inline-flex;
          align-items: center;
          gap: 5px;
          padding: 3px 8px 3px 6px;
          border-radius: 20px;
          font-size: 9.5px;
          font-weight: 700;
          letter-spacing: 0.05em;
          text-transform: uppercase;
        }
        .msp-dot {
          width: 5px; height: 5px;
          border-radius: 50%;
          flex-shrink: 0;
          animation: _blink 2.6s ease-in-out infinite;
        }

        /* Description */
        .msp-desc-label {
          font-size: 8.5px;
          font-weight: 700;
          letter-spacing: 0.14em;
          text-transform: uppercase;
          color: #c0c0c0;
          margin: 0 0 4px;
        }
        .msp-desc {
          font-size: 11.5px;
          color: #888;
          line-height: 1.65;
          margin: 0;
          display: -webkit-box;
          -webkit-line-clamp: 3;
          -webkit-box-orient: vertical;
          overflow: hidden;
        }

        /* Footer */
        .msp-footer {
          padding: 10px 13px 13px 16px;
          flex-shrink: 0;
        }
        .msp-btn {
          display: flex;
          align-items: center;
          justify-content: space-between;
          padding: 0 14px;
          width: 100%;
          height: 38px;
          background: #0f0f0f;
          color: #f5f5f5;
          border: none;
          border-radius: 10px;
          font-size: 12px;
          font-weight: 600;
          cursor: pointer;
          font-family: ${F};
          transition: background 0.14s, transform 0.14s cubic-bezier(0.16,1,0.3,1), box-shadow 0.14s;
          box-shadow: 0 1px 6px rgba(0,0,0,0.12);
        }
        .msp-btn:hover  { background: #1e1e1e; transform: translateY(-1px); box-shadow: 0 4px 14px rgba(0,0,0,0.18); }
        .msp-btn:active { transform: translateY(0); box-shadow: 0 1px 4px rgba(0,0,0,0.1); }
        .msp-btn-icon {
          width: 22px; height: 22px;
          border-radius: 6px;
          background: rgba(255,255,255,0.1);
          display: flex; align-items: center; justify-content: center;
          flex-shrink: 0;
          transition: transform 0.14s cubic-bezier(0.16,1,0.3,1);
        }
        .msp-btn:hover .msp-btn-icon { transform: translate(1px,-1px); }

        /* Backdrop + drag */
        .msp-backdrop {
          display: none;
          position: absolute; inset: 0;
          z-index: 900;
          background: rgba(0,0,0,0.28);
          animation: _bg 0.24s ease both;
        }
        .msp-drag {
          display: none;
          justify-content: center;
          padding: 10px 0 0;
          flex-shrink: 0;
        }

        /* ── Responsive ── */
        @media (max-width: 900px) {
          .msp-wrap { width: clamp(256px, 38vw, 292px); }
        }

        @media (max-width: 640px) {
          .msp-wrap {
            width: 100% !important;
            height: auto !important;
            top: auto !important;
            bottom: 0 !important;
            padding: 0 !important;
            animation: _up 0.38s cubic-bezier(0.16,1,0.3,1) both !important;
          }
          .msp-card {
            border-radius: 20px 20px 0 0 !important;
            max-height: 62vh;
            box-shadow: 0 -6px 32px rgba(0,0,0,0.1) !important;
          }
          .msp-stripe {
            top: 0; bottom: auto;
            width: 100% !important;
            height: 3px !important;
            border-radius: 20px 20px 0 0 !important;
          }
          .msp-drag   { display: flex !important; }
          .msp-backdrop { display: block !important; }
          .msp-photo img { height: 60px !important; }
        }

        @media (max-width: 380px) {
          .msp-card { max-height: 70vh !important; }
        }
      `}</style>

      {/* Backdrop */}
      <div className="msp-backdrop" onClick={onClose} />

      {/* Float wrapper */}
      <div className="msp-wrap">

        {/* Drag pill */}
        <div className="msp-drag">
          <div style={{ width: 30, height: 3, borderRadius: 10, background: "#ddd", marginBottom: 6 }} />
        </div>

        {/* Card */}
        <div className="msp-card">

          {/* Accent stripe */}
          <div className="msp-stripe" style={{ background: cat.accent }} />

          {/* Top bar */}
          <div className="msp-topbar">
            <span className="msp-emoji">{emoji}</span>
            <span className="msp-label" style={{ color: cat.text }}>{label}</span>
            <button className="msp-close" onClick={onClose} aria-label="Close">
              <FiX size={11} strokeWidth={2.5} />
            </button>
          </div>

          <div className="msp-rule" />

          {/* Photo thumbnail */}
          {hasPhoto && (
            <div className="msp-photo">
              <img src={issue.photos[0].url} alt="Issue" />
            </div>
          )}

          {/* Body */}
          <div className="msp-body">
            <h3 className="msp-title">{issue.title}</h3>

            <div className="msp-status-row">
              <span
                className="msp-status-pill"
                style={{ background: status.bg, color: status.color }}
              >
                <span className="msp-dot" style={{ background: status.dot }} />
                {status.label}
              </span>
            </div>

            {issue.description && (
              <div>
                <p className="msp-desc-label">Description</p>
                <p className="msp-desc">{issue.description}</p>
              </div>
            )}

            <div style={{ flex: 1, minHeight: 8 }} />
          </div>

          {/* Footer */}
          <div className="msp-footer">
            <button
              className="msp-btn"
              onClick={() => navigate(`/issue/${issue._id}`)}
            >
              <span>View Full Details</span>
              <span className="msp-btn-icon">
                <FiArrowUpRight size={12} strokeWidth={2.5} />
              </span>
            </button>
          </div>

        </div>
      </div>
    </>
  );
};

export default MapSidePanel;