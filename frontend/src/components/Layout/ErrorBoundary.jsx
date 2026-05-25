// frontend/src/components/Layout/ErrorBoundary.jsx
import React from 'react';

const TICKER_ITEMS = [
  'Something went wrong',
  'Unexpected error',
  'Please reload',
  'We hit a wall',
  'Try again',
];

class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, error };
  }

  componentDidCatch(error, info) {
    console.error('[ErrorBoundary] Caught error:', error, info);
  }

  handleReload = () => {
    window.location.reload();
  };

  render() {
    if (this.state.hasError) {
      return (
        <div style={{
          minHeight: '100vh',
          background: '#f9f9f8',
          display: 'flex',
          flexDirection: 'column',
          fontFamily: "'DM Sans', ui-sans-serif, system-ui, sans-serif",
        }}>

          <style>{`
            @keyframes eb-fade-up {
              from { opacity: 0; transform: translateY(18px); }
              to   { opacity: 1; transform: translateY(0); }
            }
            .eb-fade { opacity: 0; animation: eb-fade-up 0.6s ease forwards; }
            .eb-fade-1 { animation-delay: 0.05s; }
            .eb-fade-2 { animation-delay: 0.15s; }
            .eb-fade-3 { animation-delay: 0.25s; }
            .eb-fade-4 { animation-delay: 0.38s; }

            @keyframes eb-float {
              0%, 100% { transform: translateY(0px); }
              50%       { transform: translateY(-8px); }
            }
            .eb-float { animation: eb-float 4s ease-in-out infinite; }

            @keyframes eb-line-grow {
              from { transform: scaleX(0); }
              to   { transform: scaleX(1); }
            }
            .eb-line {
              transform-origin: left;
              animation: eb-line-grow 0.5s 0.4s ease forwards;
              transform: scaleX(0);
              width: 40px; height: 2px;
              background: #0f0e0d;
              margin: 0 auto 24px;
              display: block;
            }

            @keyframes eb-ticker {
              from { transform: translateX(0); }
              to   { transform: translateX(-50%); }
            }
            .eb-ticker-inner {
              display: flex; white-space: nowrap;
              animation: eb-ticker 22s linear infinite;
              width: max-content;
            }

            .eb-btn-primary {
              display: inline-flex; align-items: center; gap: 8px;
              padding: 11px 22px;
              background: #0f0e0d; color: #fff;
              font-size: 13px; font-weight: 600;
              border-radius: 10px; border: 1px solid #0f0e0d;
              cursor: pointer;
              transition: background 0.15s, box-shadow 0.15s, transform 0.15s;
              font-family: inherit;
            }
            .eb-btn-primary:hover {
              background: #2d2926;
              box-shadow: 0 6px 20px rgba(0,0,0,0.18);
              transform: translateY(-1px);
            }
          `}</style>

          {/* Grid background */}
          <div style={{
            pointerEvents: 'none',
            position: 'fixed',
            inset: 0,
            opacity: 0.04,
            backgroundImage: 'linear-gradient(#111 1px,transparent 1px),linear-gradient(90deg,#111 1px,transparent 1px)',
            backgroundSize: '48px 48px',
          }} />

          {/* Main content */}
          <div style={{
            flex: 1,
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            textAlign: 'center',
            padding: '4rem 1.25rem 0.5rem',
            position: 'relative',
          }}>

            {/* Floating ⚠️ visual */}
            <div className="eb-fade eb-fade-1 eb-float" style={{ marginBottom: 8, userSelect: 'none' }}>
              <span style={{
                fontSize: 'clamp(5rem, 15vw, 8rem)',
                fontWeight: 900,
                letterSpacing: '-0.06em',
                lineHeight: 1,
                color: '#f0eeeb',
                display: 'block',
                fontFamily: "'DM Sans', ui-sans-serif, system-ui, sans-serif",
                position: 'relative',
              }}>
                {/* Ghost text */}
                ERR
                {/* Icon overlay */}
                <span style={{
                  position: 'absolute',
                  top: '10%',
                  left: '50%',
                  transform: 'translateX(-50%)',
                  fontSize: '2.2rem',
                  filter: 'drop-shadow(0 4px 12px rgba(0,0,0,0.10))',
                  pointerEvents: 'none',
                }}>
                  ⚠️
                </span>
              </span>
            </div>

            {/* Animated underline */}
            <div className="eb-line" />

            {/* Heading */}
            <h1 className="eb-fade eb-fade-2" style={{
              fontSize: 'clamp(1.5rem, 4vw, 2rem)',
              fontWeight: 900,
              letterSpacing: '-0.035em',
              lineHeight: 1.08,
              color: '#0f0e0d',
              marginBottom: 12,
            }}>
              Something went wrong.
            </h1>

            {/* Subtext */}
            <p className="eb-fade eb-fade-3" style={{
              fontSize: 14,
              lineHeight: 1.7,
              color: '#9b9690',
              maxWidth: 320,
              margin: '0 auto 24px',
            }}>
              An unexpected error occurred. Reload the page to get back on track.
            </p>

            {/* Error detail — dev friendly */}
            {this.state.error && (
              <div className="eb-fade eb-fade-3" style={{
                fontSize: 11,
                color: '#f87171',
                background: '#fff5f5',
                border: '1px solid #fee2e2',
                borderRadius: 8,
                padding: '8px 14px',
                marginBottom: 24,
                maxWidth: 340,
                fontFamily: 'ui-monospace, monospace',
                wordBreak: 'break-all',
                lineHeight: 1.6,
              }}>
                {this.state.error.message}
              </div>
            )}

            {/* Reload button */}
            <div className="eb-fade eb-fade-4">
              <button onClick={this.handleReload} className="eb-btn-primary">
                ↺ Reload Page
              </button>
            </div>
          </div>

          {/* Marquee ticker */}
          <div style={{
            borderTop: '1px solid #f0eeeb',
            overflow: 'hidden',
            padding: '10px 0',
            position: 'relative',
          }}>
            <div className="eb-ticker-inner">
              {[0, 1].map((outerIdx) => (
                <span key={outerIdx} style={{ display: 'inline-flex', alignItems: 'center' }}>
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
    }

    return this.props.children;
  }
}

export default ErrorBoundary;