import { useEffect, useRef, useState } from 'react';
import './admin-machine.css';

type Device = Navigator & { connection?: { saveData?: boolean }; deviceMemory?: number };

export default function AdminMachine() {
  const panel = useRef<HTMLDivElement>(null);
  const [animate, setAnimate] = useState(false);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const device = navigator as Device;
    if (device.connection?.saveData || (device.deviceMemory ?? 4) < 3 || !window.WebGL2RenderingContext) return;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
    const update = () => {
      if (reduced.matches) setReady(false);
      setAnimate(!reduced.matches);
    };
    update();
    reduced.addEventListener('change', update);
    return () => reduced.removeEventListener('change', update);
  }, []);

  useEffect(() => {
    const host = panel.current;
    const canvas = host?.querySelector('canvas');
    if (!animate || !host || !canvas) return;
    let active = true;
    let dispose: (() => void) | undefined;
    const showBlueprint = () => {
      if (!active) return;
      setReady(false);
      setAnimate(false);
    };
    canvas.addEventListener('webglcontextlost', showBlueprint);
    import('../scene3d/HeroScene').then(({ mountHeroScene }) => {
      if (!active) return;
      dispose = mountHeroScene({
        canvas, host, centered: true, interactive: true,
        lite: window.matchMedia('(pointer: coarse), (max-width: 900px)').matches,
        onReady: () => { if (active) setReady(true); },
      });
      // OrbitControls disables native touch gestures. Reserve vertical swipes and pinch for the page.
      canvas.style.touchAction = 'pan-y pinch-zoom';
    }).catch(showBlueprint);
    return () => {
      active = false;
      canvas.removeEventListener('webglcontextlost', showBlueprint);
      dispose?.();
    };
  }, [animate]);

  return (
    <div ref={panel} className={ready ? 'admin-machine is-ready' : 'admin-machine'} aria-hidden="true">
      {animate && <canvas />}
    </div>
  );
}
