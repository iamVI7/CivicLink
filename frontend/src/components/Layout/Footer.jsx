import React from "react";
import { Link } from "react-router-dom";
import { FiMap, FiMail } from "react-icons/fi";

const Footer = () => {

  const navLinks = [
    { to: "/",                   label: "Home"          },
    { to: "/report",             label: "Report Issue"  },
    { to: "/map",                label: "Community"     },
    { to: "/privacy-policy",     label: "Privacy"       },
    { to: "/terms-of-service",   label: "Terms"         },
  ];

  return (
    <div className="f1c-wrap" style={{ padding: "0 20px 20px", fontFamily: "'DM Sans', sans-serif" }}>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=DM+Sans:wght@300;400;500;600;700&family=DM+Mono:wght@300;400&display=swap');

        .f1c-wrap * { box-sizing: border-box; }

        /* ── Shell ── */
        .f1c-shell {
          background: #0f0e0d;
          border-radius: 14px;
          overflow: hidden;
          position: relative;
        }

        /* ── Decorative SVG panels ── */
        .f1c-deco {
          position: absolute;
          top: 0; bottom: 0;
          width: 200px;
          opacity: 0.13;
          pointer-events: none;
          z-index: 0;
        }
        .f1c-deco-l { left: 0; }
        .f1c-deco-r { right: 0; transform: scaleX(-1); }

        /* ── Body ── */
        .f1c-body {
          position: relative;
          z-index: 1;
          padding: 36px 220px 22px;
          text-align: center;
        }

        /* ── Logo row ── */
        .f1c-logo-row {
          display: inline-flex;
          align-items: center;
          gap: 9px;
          text-decoration: none;
          margin-bottom: 16px;
        }
        .f1c-logo-mark {
          width: 34px; height: 34px;
          background: rgba(255,255,255,0.12);
          border: 1.5px solid rgba(255,255,255,0.22);
          border-radius: 9px;
          display: flex; align-items: center; justify-content: center;
          flex-shrink: 0;
        }
        .f1c-brand-name {
          font-size: 14px; font-weight: 700;
          color: #fff; letter-spacing: -0.03em;
        }

        /* ── Headline ── */
        .f1c-headline {
          font-size: 19px; font-weight: 700;
          color: #fff; letter-spacing: -0.035em;
          margin: 0 0 6px; line-height: 1.2;
        }
        .f1c-sub {
          font-size: 12px; font-weight: 400;
          color: rgba(255,255,255,0.55);
          margin: 0 auto 18px;
          line-height: 1.65; max-width: 300px;
          letter-spacing: -0.01em;
        }

        /* ── Contact link ── */
        .f1c-contact-link {
          display: inline-flex; align-items: center; gap: 7px;
          font-size: 13px; font-weight: 400;
          color: rgba(255,255,255,0.45);
          text-decoration: none;
          margin-bottom: 18px;
          letter-spacing: -0.01em;
          transition: color 0.14s;
        }
        .f1c-contact-link:hover { color: rgba(255,255,255,0.8); }

        /* ── Nav row ── */
        .f1c-nav {
          display: flex; align-items: center;
          justify-content: center; flex-wrap: wrap;
        }
        .f1c-nav-link {
          font-size: 11.5px; font-weight: 500;
          color: rgba(255,255,255,0.45);
          text-decoration: none;
          padding: 5px 14px;
          border-right: 1px solid rgba(255,255,255,0.1);
          letter-spacing: -0.01em;
          transition: color 0.14s;
        }
        .f1c-nav-link:last-child { border-right: none; }
        .f1c-nav-link:hover { color: #fff; }

        /* ── Bottom bar ── */
        .f1c-bar {
          position: relative; z-index: 1;
          background: #0a0908;
          border-top: 1px solid rgba(255,255,255,0.07);
          padding: 10px 28px;
          display: flex; align-items: center;
          justify-content: space-between;
          flex-wrap: wrap; gap: 6px;
        }
        .f1c-copy {
          font-family: 'DM Mono', monospace;
          font-size: 10px; font-weight: 300;
          color: rgba(255,255,255,0.3);
          letter-spacing: 0.03em;
        }
        .f1c-loc {
          font-family: 'DM Mono', monospace;
          font-size: 10px; font-weight: 300;
          color: rgba(255,255,255,0.3);
          letter-spacing: 0.07em;
        }

        /* ── Responsive ── */
        @media (max-width: 860px) {
          .f1c-body { padding: 32px 60px 20px; }
          .f1c-deco { width: 80px; opacity: 0.07; }
        }
        @media (max-width: 560px) {
          .f1c-body { padding: 28px 20px 18px; }
          .f1c-deco { display: none; }
          .f1c-bar  { padding: 10px 20px; }
          .f1c-wrap { padding: 0 12px 14px !important; }
          .f1c-form { max-width: 100%; }
        }
      `}</style>

      <div className="f1c-shell">

        {/* ── Left decorative art ── */}
        <svg className="f1c-deco f1c-deco-l" viewBox="0 0 200 240" fill="none" xmlns="http://www.w3.org/2000/svg">
          <circle cx="60" cy="48" r="32" stroke="white" strokeWidth="1.2"/>
          <path d="M18 80 Q52 56 80 102 Q108 148 58 168" stroke="white" strokeWidth="1" fill="none"/>
          <circle cx="92" cy="178" r="15" stroke="white" strokeWidth="1"/>
          <path d="M28 24 Q72 6 102 50" stroke="white" strokeWidth="1" fill="none"/>
          <line x1="8" y1="118" x2="148" y2="118" stroke="white" strokeWidth="0.7"/>
          <circle cx="34" cy="138" r="8" stroke="white" strokeWidth="0.8"/>
          <path d="M10 200 Q40 180 70 205 Q100 228 130 210" stroke="white" strokeWidth="0.8" fill="none"/>
          <circle cx="155" cy="55" r="5" stroke="white" strokeWidth="0.8"/>
          <path d="M5 60 Q20 40 35 62" stroke="white" strokeWidth="0.8" fill="none"/>
          <line x1="60" y1="220" x2="180" y2="220" stroke="white" strokeWidth="0.6"/>
        </svg>

        {/* ── Right decorative art (mirrored via CSS scaleX) ── */}
        <svg className="f1c-deco f1c-deco-r" viewBox="0 0 200 240" fill="none" xmlns="http://www.w3.org/2000/svg">
          <circle cx="60" cy="48" r="32" stroke="white" strokeWidth="1.2"/>
          <path d="M18 80 Q52 56 80 102 Q108 148 58 168" stroke="white" strokeWidth="1" fill="none"/>
          <circle cx="92" cy="178" r="15" stroke="white" strokeWidth="1"/>
          <path d="M28 24 Q72 6 102 50" stroke="white" strokeWidth="1" fill="none"/>
          <line x1="8" y1="118" x2="148" y2="118" stroke="white" strokeWidth="0.7"/>
          <circle cx="34" cy="138" r="8" stroke="white" strokeWidth="0.8"/>
          <path d="M10 200 Q40 180 70 205 Q100 228 130 210" stroke="white" strokeWidth="0.8" fill="none"/>
          <circle cx="155" cy="55" r="5" stroke="white" strokeWidth="0.8"/>
          <path d="M5 60 Q20 40 35 62" stroke="white" strokeWidth="0.8" fill="none"/>
          <line x1="60" y1="220" x2="180" y2="220" stroke="white" strokeWidth="0.6"/>
        </svg>

        {/* ── Main body ── */}
        <div className="f1c-body">

          {/* Logo */}
          <Link to="/" className="f1c-logo-row">
            <div className="f1c-logo-mark">
              <FiMap size={15} color="rgba(255,255,255,0.85)" />
            </div>
            <span className="f1c-brand-name">CivicLink</span>
          </Link>

          {/* Headline */}
          <p className="f1c-headline">Your city. Your voice.</p>
          <p className="f1c-sub">
            Report issues, track progress, and hold authorities accountable — together.
          </p>

          {/* Contact link */}
          <a
            href="mailto:support@civiclink.com"
            className="f1c-contact-link"
          >
            <FiMail size={13} />
            support@civiclink.com
          </a>

          {/* Nav links */}
          <nav className="f1c-nav">
            {navLinks.map(({ to, label }) => (
              <Link key={to} to={to} className="f1c-nav-link">
                {label}
              </Link>
            ))}
          </nav>

        </div>

        {/* ── Bottom bar ── */}
        <div className="f1c-bar">
          <span className="f1c-copy">© {new Date().getFullYear()} CivicLink. All rights reserved.</span>
          <span className="f1c-loc">Prayagraj · India</span>
        </div>

      </div>
    </div>
  );
};

export default Footer;