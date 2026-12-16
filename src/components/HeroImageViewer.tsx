import { useCallback, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Move3d, X, RotateCcw, Plus, Minus } from 'lucide-react';

/*
 * Hero image 3D viewer.
 *
 * "View in 3D" button on the hero → portal lightbox showing the full
 * photograph with a 3D perspective entrance, drag-to-rotate (mouse + touch),
 * pinch-to-zoom on touch, wheel-to-zoom on desktop, and reset / close
 * controls.
 *
 * Interaction uses native DOM listeners (not React's synthetic pointer
 * events). React's pointer event bridge marks touchmove listeners as
 * passive, which means we can't preventDefault and the browser's native
 * pan-to-scroll / pinch-to-zoom hijacks drags on mobile. Attaching
 * `{ passive: false }` listeners via useEffect fixes that cleanly.
 *
 * Reduced motion disables tilt + entrance; ambient tilt is desktop-only.
 */
type Props = { src: string; alt: string };

const CLAMP = (v: number, min: number, max: number) => Math.max(min, Math.min(max, v));
const ROT_MAX = 60;
const SCALE_MIN = 0.6;
const SCALE_MAX = 2.4;

export default function HeroImageViewer({ src, alt }: Props) {
  const [open, setOpen] = useState(false);
  const [rot, setRot] = useState({ x: 0, y: 0 });
  const [scale, setScale] = useState(1);
  const [dragging, setDragging] = useState(false);

  // Mirrors of state used by native event handlers that would otherwise
  // close over stale values from the mount they were created in.
  const rotRef = useRef({ x: 0, y: 0 });
  const scaleRef = useRef(1);
  const dragRef = useRef<{ x: number; y: number; rx: number; ry: number } | null>(null);
  const pinchRef = useRef<{ dist: number; scale: number } | null>(null);

  const stageRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const reducedMotion = typeof window !== 'undefined'
    && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const openViewer = useCallback(() => setOpen(true), []);
  const closeViewer = useCallback(() => {
    setOpen(false);
    window.setTimeout(() => triggerRef.current?.focus(), 30);
  }, []);

  const applyRot = useCallback((x: number, y: number) => {
    rotRef.current = { x, y };
    setRot({ x, y });
  }, []);
  const applyScale = useCallback((s: number) => {
    scaleRef.current = s;
    setScale(s);
  }, []);
  const reset = useCallback(() => {
    applyRot(0, 0);
    applyScale(1);
  }, [applyRot, applyScale]);
  const zoomIn = useCallback(() => applyScale(CLAMP(scaleRef.current + 0.2, SCALE_MIN, SCALE_MAX)), [applyScale]);
  const zoomOut = useCallback(() => applyScale(CLAMP(scaleRef.current - 0.2, SCALE_MIN, SCALE_MAX)), [applyScale]);

  // Mount/unmount keyboard + body lock.
  useEffect(() => {
    if (!open) {
      reset();
      return;
    }
    document.documentElement.classList.add('hero-viewer-open');
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') closeViewer();
      else if (event.key === '0' || event.key === 'r' || event.key === 'R') reset();
      else if (event.key === '+' || event.key === '=') zoomIn();
      else if (event.key === '-' || event.key === '_') zoomOut();
    };
    window.addEventListener('keydown', onKey);
    return () => {
      document.documentElement.classList.remove('hero-viewer-open');
      window.removeEventListener('keydown', onKey);
    };
  }, [open, closeViewer, reset, zoomIn, zoomOut]);

  // Native touch + mouse + wheel handlers.
  useEffect(() => {
    if (!open || !stageRef.current) return;
    const stage = stageRef.current;

    const onTouchStart = (event: TouchEvent) => {
      if (event.touches.length === 1) {
        dragRef.current = {
          x: event.touches[0].clientX,
          y: event.touches[0].clientY,
          rx: rotRef.current.x,
          ry: rotRef.current.y,
        };
        setDragging(true);
      } else if (event.touches.length === 2) {
        dragRef.current = null;
        const t1 = event.touches[0];
        const t2 = event.touches[1];
        const dist = Math.hypot(t2.clientX - t1.clientX, t2.clientY - t1.clientY);
        pinchRef.current = { dist, scale: scaleRef.current };
        setDragging(false);
      }
    };
    const onTouchMove = (event: TouchEvent) => {
      if (reducedMotion) return;
      if (event.touches.length === 1 && dragRef.current) {
        event.preventDefault();
        const dx = event.touches[0].clientX - dragRef.current.x;
        const dy = event.touches[0].clientY - dragRef.current.y;
        applyRot(
          CLAMP(dragRef.current.rx - dy * 0.5, -ROT_MAX, ROT_MAX),
          CLAMP(dragRef.current.ry + dx * 0.5, -ROT_MAX, ROT_MAX),
        );
      } else if (event.touches.length === 2 && pinchRef.current) {
        event.preventDefault();
        const t1 = event.touches[0];
        const t2 = event.touches[1];
        const dist = Math.hypot(t2.clientX - t1.clientX, t2.clientY - t1.clientY);
        const ratio = dist / pinchRef.current.dist;
        applyScale(CLAMP(pinchRef.current.scale * ratio, SCALE_MIN, SCALE_MAX));
      }
    };
    const onTouchEnd = () => {
      dragRef.current = null;
      pinchRef.current = null;
      setDragging(false);
    };

    const onMouseDown = (event: MouseEvent) => {
      if (event.button !== 0) return;
      event.preventDefault();
      dragRef.current = {
        x: event.clientX,
        y: event.clientY,
        rx: rotRef.current.x,
        ry: rotRef.current.y,
      };
      setDragging(true);
    };
    const onWindowMouseMove = (event: MouseEvent) => {
      if (reducedMotion) return;
      if (dragRef.current) {
        const dx = event.clientX - dragRef.current.x;
        const dy = event.clientY - dragRef.current.y;
        applyRot(
          CLAMP(dragRef.current.rx - dy * 0.5, -ROT_MAX, ROT_MAX),
          CLAMP(dragRef.current.ry + dx * 0.5, -ROT_MAX, ROT_MAX),
        );
        return;
      }
      // Ambient hover tilt when the cursor is over the stage.
      if (!stage) return;
      const rect = stage.getBoundingClientRect();
      const inside = event.clientX >= rect.left && event.clientX <= rect.right
        && event.clientY >= rect.top && event.clientY <= rect.bottom;
      if (!inside) return;
      const px = (event.clientX - rect.left) / rect.width - 0.5;
      const py = (event.clientY - rect.top) / rect.height - 0.5;
      applyRot(CLAMP(-py * 14, -14, 14), CLAMP(px * 18, -18, 18));
    };
    const onWindowMouseUp = () => {
      if (!dragRef.current) return;
      dragRef.current = null;
      setDragging(false);
    };
    const onWheel = (event: WheelEvent) => {
      event.preventDefault();
      const delta = event.deltaY < 0 ? 0.1 : -0.1;
      applyScale(CLAMP(scaleRef.current + delta, SCALE_MIN, SCALE_MAX));
    };

    stage.addEventListener('touchstart', onTouchStart, { passive: true });
    stage.addEventListener('touchmove', onTouchMove, { passive: false });
    stage.addEventListener('touchend', onTouchEnd);
    stage.addEventListener('touchcancel', onTouchEnd);
    stage.addEventListener('mousedown', onMouseDown);
    stage.addEventListener('wheel', onWheel, { passive: false });
    window.addEventListener('mousemove', onWindowMouseMove);
    window.addEventListener('mouseup', onWindowMouseUp);
    return () => {
      stage.removeEventListener('touchstart', onTouchStart);
      stage.removeEventListener('touchmove', onTouchMove);
      stage.removeEventListener('touchend', onTouchEnd);
      stage.removeEventListener('touchcancel', onTouchEnd);
      stage.removeEventListener('mousedown', onMouseDown);
      stage.removeEventListener('wheel', onWheel);
      window.removeEventListener('mousemove', onWindowMouseMove);
      window.removeEventListener('mouseup', onWindowMouseUp);
    };
  }, [open, applyRot, applyScale, reducedMotion]);

  const onBackdrop = (event: React.MouseEvent<HTMLDivElement>) => {
    if (event.target === event.currentTarget) closeViewer();
  };

  return (
    <>
      <button
        ref={triggerRef}
        type="button"
        className="hero-view-btn"
        aria-label="View this image in 3D"
        onClick={openViewer}
      >
        <Move3d size={16}/>
        <span>View in 3D</span>
      </button>
      {open && createPortal(
        <div className="hero-viewer" role="dialog" aria-modal="true" aria-label="3D image viewer" onClick={onBackdrop}>
          <div className="hero-viewer-shell">
            <div
              className={`hero-viewer-stage${dragging ? ' is-dragging' : ''}`}
              ref={stageRef}
            >
              <div
                className="hero-viewer-image"
                style={{ transform: `perspective(1400px) rotateX(${rot.x}deg) rotateY(${rot.y}deg) scale(${scale})` }}
              >
                <img src={src} alt={alt} draggable={false}/>
                <div className="hero-viewer-shine" aria-hidden="true"/>
              </div>
            </div>
            <div className="hero-viewer-controls">
              <button type="button" className="hero-viewer-ctrl hero-viewer-zoom" onClick={zoomOut} aria-label="Zoom out"><Minus size={16}/></button>
              <button type="button" className="hero-viewer-ctrl" onClick={reset} aria-label="Reset view"><RotateCcw size={13}/><span>Reset</span></button>
              <button type="button" className="hero-viewer-ctrl hero-viewer-zoom" onClick={zoomIn} aria-label="Zoom in"><Plus size={16}/></button>
              <div className="hero-viewer-hint" aria-hidden="true">Drag to rotate · Pinch / buttons to zoom</div>
              <button type="button" className="hero-viewer-close" onClick={closeViewer} aria-label="Close viewer"><X size={20}/></button>
            </div>
          </div>
        </div>,
        document.body,
      )}
    </>
  );
}
