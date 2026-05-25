// frontend/src/pages/NotFound.jsx
import React, { useEffect } from 'react';
import { Link } from 'react-router-dom';
import { FiArrowRight } from 'react-icons/fi';

const GlobalStyles = () => (
  <style>{`
    @keyframes nf-fade-up {
      from { opacity: 0; transform: translateY(18px); }
      to   { opacity: 1; transform: translateY(0); }
    }
    .nf-fade { opacity: 0; animation: nf-fade-up 0.6s ease forwards; }
    .nf-fade-1 { animation-delay: 0.05s; }
    .nf-fade-2 { animation-delay: 0.15s; }
    .nf-fade-3 { animation-delay: 0.25s; }
    .nf-fade-4 { animation-delay: 0.38s; }
    .nf-fade-5 { animation-delay: 0.50s; }

    @keyframes nf-float {
      0%, 100% { transform: translateY(0px); }
      50%       { transform: translateY(-8px); }
    }
    .nf-float { animation: nf-float 4s ease-in-out infinite; }

    @keyframes nf-line-grow {
      from { transform: scaleX(0); }
      to   { transform: scaleX(1); }
    }
    .nf-line {
      transform-origin: left;
      animation: nf-line-grow 0.5s 0.4s ease forwards;
      transform: scaleX(0);
    }

    @keyframes nf-ticker {
      from { transform: translateX(0); }
      to   { transform: translateX(-50%); }
    }
    .nf-ticker-inner {
      display: flex; white-space: nowrap;
      animation: nf-ticker 22s linear infinite;
      width: max-content;
    }

    .nf-btn-primary {
      display: inline-flex; align-items: center; gap: 8px;
      padding: 11px 22px;
      background: #0f0e0d; color: #fff;
      font-size: 13px; font-weight: 600;
      border-radius: 10px; border: 1px solid #0f0e0d;
      transition: background 0.15s, box-shadow 0.15s, transform 0.15s;
      text-decoration: none;
    }
    .nf-btn-primary:hover {
      background: #2d2926;
      box-shadow: 0 6px 20px rgba(0,0,0,0.18);
      transform: translateY(-1px);
    }
    .nf-btn-secondary {
      display: inline-flex; align-items: center; gap: 8px;
      padding: 11px 22px;
      background: #fff; color: #6b6560;
      font-size: 13px; font-weight: 500;
      border-radius: 10px; border: 1px solid #e8e5e0;
      transition: border-color 0.15s, color 0.15s;
      text-decoration: none;
    }
    .nf-btn-secondary:hover { border-color: #c8c4be; color: #0f0e0d; }

  `}</style>
);

const FourOhFour = () => (
  <div className="nf-float select-none" style={{ position: 'relative', display: 'inline-block' }}>
    {/* Ghost number */}
    <span style={{
      fontSize: 'clamp(7rem, 20vw, 12rem)',
      fontWeight: 900,
      letterSpacing: '-0.06em',
      lineHeight: 1,
      color: '#f0eeeb',
      display: 'block',
      fontFamily: "'DM Sans', ui-sans-serif, system-ui, sans-serif",
    }}>
      404
    </span>
    {/* Pin floating over the zero */}
    <div style={{
      position: 'absolute',
      top: '18%',
      left: '50%',
      transform: 'translateX(-50%)',
      fontSize: '2rem',
      filter: 'drop-shadow(0 4px 12px rgba(0,0,0,0.12))',
      pointerEvents: 'none',
    }}>
      📍
    </div>
  </div>
);

const TICKER_ITEMS = [
  'Page not found',
  'Wrong turn taken',
  'Nothing to see here',
  'Lost on the map',
  'Dead end',
];

const NotFound = () => {
  useEffect(() => {
    document.title = '404 — Page Not Found · CivicLink';
  }, []);

  return (
    <div className="min-h-screen bg-[#f9f9f8] flex flex-col">
      <GlobalStyles />

      {/* Grid background — same as Home */}
      <div
        className="pointer-events-none fixed inset-0 opacity-[0.04]"
        style={{
          backgroundImage: 'linear-gradient(#111 1px,transparent 1px),linear-gradient(90deg,#111 1px,transparent 1px)',
          backgroundSize: '48px 48px',
        }}
      />

      {/* Main content */}
      <div className="relative flex-1 flex flex-col items-center justify-center text-center px-5 pt-16 pb-2">

        {/* Floating 404 numeral */}
        <div className="nf-fade nf-fade-1 mb-1">
          <FourOhFour />
        </div>

        {/* Animated underline */}
        <div
          className="nf-line mb-6"
          style={{ width: 40, height: 2, background: '#0f0e0d', margin: '0 auto 24px' }}
        />

        {/* Heading */}
        <h1 className="nf-fade nf-fade-2 text-[1.75rem] sm:text-[2.2rem] font-black tracking-[-0.035em] leading-[1.08] text-[#0f0e0d] mb-3">
          Page not found.
        </h1>

        {/* Subtext */}
        <p className="nf-fade nf-fade-3 text-[14px] sm:text-[15px] leading-relaxed text-[#9b9690] max-w-[340px] mx-auto mb-8">
          This page doesn't exist or may have been moved.
          Head back home to find what you're looking for.
        </p>

        {/* CTAs */}
        <div className="nf-fade nf-fade-4 flex flex-wrap items-center justify-center gap-2.5">
          <Link to="/" className="nf-btn-primary">
            Go Home <FiArrowRight size={13} />
          </Link>
          <Link to="/map" className="nf-btn-secondary">
            Browse Map
          </Link>
        </div>
      </div>

      {/* Marquee ticker — mirrors Home's ticker */}
      <div className="relative border-t border-[#f0eeeb] overflow-hidden py-3.5">
        <div className="nf-ticker-inner">
          {[0, 1].map((outerIdx) => (
            <span key={outerIdx} className="inline-flex items-center">
              {TICKER_ITEMS.map((text, i) => (
                <React.Fragment key={i}>
                  <span style={{
                    fontSize: 11,
                    fontWeight: 600,
                    color: '#d4d0cb',
                    textTransform: 'uppercase',
                    letterSpacing: '0.1em',
                    padding: '0 24px',
                    fontFamily: "'DM Sans', ui-sans-serif, system-ui, sans-serif",
                  }}>
                    {text}
                  </span>
                  <span style={{
                    width: 4, height: 4, borderRadius: '50%',
                    background: '#dedad5', flexShrink: 0, display: 'inline-block',
                  }} />
                </React.Fragment>
              ))}
            </span>
          ))}
        </div>
      </div>
    </div>
  );
};

export default NotFound;