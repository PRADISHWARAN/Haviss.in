import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';

// A short, once-per-session welcome for desktop visitors entering through Home.
const SESSION_KEY = 'haviss-intro-shown';
const TOTAL_MS = 1150;

function shouldShow(): boolean {
  if (typeof window === 'undefined' || window.location.pathname !== '/' || window.location.hash) return false;
  try { if (sessionStorage.getItem(SESSION_KEY) === '1') return false; } catch { /* no storage */ }
  if (window.matchMedia('(prefers-reduced-motion: reduce), (max-width: 760px)').matches) return false;
  return true;
}

export default function IntroReveal() {
  const [active, setActive] = useState(shouldShow);
  const [leaving, setLeaving] = useState(false);

  useEffect(() => {
    if (!active) return;
    try { sessionStorage.setItem(SESSION_KEY, '1'); } catch { /* no storage */ }
    const dismiss = () => setActive(false);
    document.documentElement.classList.add('intro-reveal-open');
    const leave = window.setTimeout(() => setLeaving(true), TOTAL_MS - 260);
    const unmount = window.setTimeout(dismiss, TOTAL_MS);
    window.addEventListener('keydown', dismiss);
    return () => {
      window.clearTimeout(leave);
      window.clearTimeout(unmount);
      window.removeEventListener('keydown', dismiss);
      document.documentElement.classList.remove('intro-reveal-open');
    };
  }, [active]);

  if (!active) return null;

  return createPortal(
    <div
      className={`intro-reveal${leaving ? ' is-leaving' : ''}`}
      role="status"
      aria-label="Loading HAVISS"
      onClick={() => setActive(false)}
    >
      {/* Grid background that drifts like a graticule */}
      <div className="intro-grid-bg" aria-hidden="true"/>

      {/* X / Y / Z measurement axes draw from the centre outward */}
      <div className="intro-axes" aria-hidden="true">
        <span className="intro-axis intro-x"><i/><b>X</b></span>
        <span className="intro-axis intro-y"><i/><b>Y</b></span>
        <span className="intro-axis intro-z"><i/><b>Z</b></span>
      </div>

      {/* Probe ball that scans across the wordmark */}
      <span className="intro-probe" aria-hidden="true">
        <span className="intro-probe-trail"/>
        <span className="intro-probe-ball"/>
      </span>

      {/* The wordmark being "measured" */}
      <div className="intro-wordmark">
        <strong>
          {['H','A','V','I','S','S'].map((ch, i) => (
            <span key={i} style={{ animationDelay: `${90 + i * 53}ms` }}>{ch}</span>
          ))}
        </strong>
        <small>3D&nbsp;METROLOGY&nbsp;SOLUTIONS</small>
      </div>

      {/* HUD readouts — fake live coordinates to reinforce the metrology theme */}
      <div className="intro-hud" aria-hidden="true">
        <span className="intro-hud-dot"/>SCAN · AXIS ALIGN · READY
      </div>

      <div className="intro-skip" aria-hidden="true">Click to skip</div>
    </div>,
    document.body,
  );
}
