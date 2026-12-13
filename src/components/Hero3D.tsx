import { useEffect, useRef, useState } from 'react';

/*
 * Client-only loader for the interactive 3D machine in the home hero.
 * The hero photo stays as the first paint (and as the fallback); the 3D scene is fetched after the
 * page has loaded and fades in once its first frame is drawn. It is skipped for reduced motion,
 * data-saver, low-memory devices and browsers without WebGL 2.
 */
type Mode = 'idle' | 'loading' | 'ready' | 'off';

type NetworkInfo = { saveData?: boolean };
type DeviceHints = Navigator & { connection?: NetworkInfo; deviceMemory?: number };

function canRun3D() {
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return false;
  const nav = navigator as DeviceHints;
  if (nav.connection?.saveData) return false;
  if (nav.deviceMemory !== undefined && nav.deviceMemory < 3) return false;
  try {
    const gl = document.createElement('canvas').getContext('webgl2');
    gl?.getExtension('WEBGL_lose_context')?.loseContext();
    return !!gl;
  } catch {
    return false;
  }
}

type IdleWindow = Window & {
  requestIdleCallback?: (cb: () => void, opts?: { timeout: number }) => number;
  cancelIdleCallback?: (id: number) => void;
};

export default function Hero3D() {
  const [mode, setMode] = useState<Mode>('idle');
  const [interactive, setInteractive] = useState(false);
  const [hint, setHint] = useState(true);
  const wrap = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const hx = useRef<HTMLElement>(null);
  const hy = useRef<HTMLElement>(null);
  const hz = useRef<HTMLElement>(null);
  const status = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const host = wrap.current?.closest<HTMLElement>('.hero');
    if (!host || !canvas.current || !canRun3D()) { setMode('off'); return; }
    const fine = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
    const lite = !fine || window.innerWidth < 900;
    setInteractive(fine);

    const w = window as IdleWindow;
    let disposed = false;
    let dispose: (() => void) | undefined;
    let idle = 0;
    let timer = 0;

    const begin = () => {
      if (disposed) return;
      setMode('loading');
      import('../scene3d/HeroScene')
        .then(({ mountHeroScene }) => {
          if (disposed || !canvas.current) return;
          const hud = hx.current && hy.current && hz.current && status.current
            ? { x: hx.current, y: hy.current, z: hz.current, status: status.current }
            : undefined;
          dispose = mountHeroScene({
            canvas: canvas.current,
            host,
            hud,
            interactive: fine,
            lite,
            onReady: () => { if (!disposed) setMode('ready'); },
            onFirstInteraction: () => setHint(false),
          });
        })
        .catch(() => { if (!disposed) setMode('off'); });
    };
    const schedule = () => {
      if (w.requestIdleCallback) idle = w.requestIdleCallback(begin, { timeout: 1800 });
      else timer = window.setTimeout(begin, 600);
    };
    if (document.readyState === 'complete') schedule();
    else window.addEventListener('load', schedule, { once: true });

    return () => {
      disposed = true;
      window.removeEventListener('load', schedule);
      if (idle) w.cancelIdleCallback?.(idle);
      window.clearTimeout(timer);
      dispose?.();
    };
  }, []);

  return (
    <div ref={wrap} className={`hero-3d is-${mode}`} aria-hidden="true">
      <canvas ref={canvas} className="hero-3d-canvas" />
      <div className="hero-hud">
        <div className="hud-title"><span className="hud-dot" />LIVE PROBING · DCC CMM</div>
        <div className="hud-axes">
          <div><span>X</span><b ref={hx}> 000.000</b><i>mm</i></div>
          <div><span>Y</span><b ref={hy}> 000.000</b><i>mm</i></div>
          <div><span>Z</span><b ref={hz}> 000.000</b><i>mm</i></div>
        </div>
        <div className="hud-status" ref={status}>DCC CMM · READY · ISO 10360-2</div>
      </div>
      {interactive && hint && mode === 'ready' && <div className="hero-3d-hint"><span />DRAG TO ROTATE</div>}
    </div>
  );
}
