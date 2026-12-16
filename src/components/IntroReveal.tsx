import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';

/*
 * Cinematic intro reveal — plays once per session on the very first visit.
 *
 * A CMM-style scan builds the HAVISS wordmark:
 *   1. X / Y / Z measurement axes draw across the screen
 *   2. A probe ball traces the word HAVISS letter by letter
 *   3. The subtitle fades in underneath
 *   4. The whole scene lifts into depth and fades, handing over to the page
 *
 * First impression is "this is a 3D metrology company" — no copy required.
 *
 * Skippable with a tap/click/Enter, respects prefers-reduced-motion
 * (dismisses immediately in that case), and does not block search-engine
 * crawlers since React hydrates after the HTML is served.
 */
const SESSION_KEY = 'haviss-intro-shown';
const TOTAL_MS = 2800;

function shouldShow(): boolean {
  if (typeof window === 'undefined') return false;
  try { if (sessionStorage.getItem(SESSION_KEY) === '1') return false; } catch { /* no storage */ }
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return false;
  return true;
}

export default function IntroReveal() {
  const [active, setActive] = useState(false);
  const [leaving, setLeaving] = useState(false);

  useEffect(() => {
    if (!shouldShow()) return;
    setActive(true);
    try { sessionStorage.setItem(SESSION_KEY, '1'); } catch { /* ignore */ }
    const leave = window.setTimeout(() => setLeaving(true), TOTAL_MS - 420);
    const unmount = window.setTimeout(() => setActive(false), TOTAL_MS);
    return () => { window.clearTimeout(leave); window.clearTimeout(unmount); };
  }, []);

  useEffect(() => {
    if (!active) return;
    document.documentElement.classList.add('intro-reveal-open');
    return () => document.documentElement.classList.remove('intro-reveal-open');
  }, [active]);

  const skip = () => { setLeaving(true); window.setTimeout(() => setActive(false), 320); };

  if (!active) return null;

  return createPortal(
    <div
      className={`intro-reveal${leaving ? ' is-leaving' : ''}`}
      role="status"
      aria-label="Loading HAVISS"
      onClick={skip}
      onKeyDown={event => { if (event.key === 'Enter' || event.key === ' ') skip(); }}
      tabIndex={-1}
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
            <span key={i} style={{ animationDelay: `${520 + i * 110}ms` }}>{ch}</span>
          ))}
        </strong>
        <small>3D&nbsp;METROLOGY&nbsp;SOLUTIONS</small>
      </div>

      {/* HUD readouts — fake live coordinates to reinforce the metrology theme */}
      <div className="intro-hud" aria-hidden="true">
        <span className="intro-hud-dot"/>SCAN · AXIS ALIGN · READY
      </div>

      <div className="intro-skip" aria-hidden="true">Tap to skip</div>
    </div>,
    document.body,
  );
}
