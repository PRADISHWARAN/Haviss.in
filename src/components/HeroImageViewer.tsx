import { useCallback, useEffect, useId, useRef, useState, type KeyboardEvent } from 'react';
import { createPortal } from 'react-dom';
import { Move3d, X, RotateCcw, Plus, Minus } from 'lucide-react';
import './hero-image-viewer.css';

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
 * Reduced motion skips the entrance and hover tilt but keeps manual controls.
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

  const dialogRef = useRef<HTMLDialogElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const manualRotation = useRef(false);
  const hintId = useId();
  const reducedMotion = typeof window !== 'undefined'
    && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const openViewer = useCallback(() => setOpen(true), []);
  const closeViewer = useCallback(() => {
    dialogRef.current?.close();
    setOpen(false);
    triggerRef.current?.focus({ preventScroll: true });
  }, []);

  const applyRot = useCallback((x: number, y: number) => {
    const next = { x: CLAMP(x, -ROT_MAX, ROT_MAX), y: CLAMP(y, -ROT_MAX, ROT_MAX) };
    rotRef.current = next;
    setRot(next);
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

  const onKey = (event: KeyboardEvent<HTMLDialogElement>) => {
    if (event.altKey || event.ctrlKey || event.metaKey) return;
    const { x, y } = rotRef.current;
    switch (event.key) {
      case 'ArrowUp': applyRot(x + 5, y); break;
      case 'ArrowDown': applyRot(x - 5, y); break;
      case 'ArrowLeft': applyRot(x, y - 5); break;
      case 'ArrowRight': applyRot(x, y + 5); break;
      case '0': case 'r': case 'R': reset(); break;
      case '+': case '=': zoomIn(); break;
      case '-': case '_': zoomOut(); break;
      default: return;
    }
    event.preventDefault();
    manualRotation.current = true;
  };

  // Native modal focus containment keeps the page and chat controls out of the tab order.
  useEffect(() => {
    if (!open) {
      dragRef.current = null;
      pinchRef.current = null;
      manualRotation.current = false;
      setDragging(false);
      reset();
      return;
    }
    const dialog = dialogRef.current;
    dialog?.showModal();
    document.documentElement.classList.add('hero-viewer-open');
    return () => {
      dialog?.close();
      document.documentElement.classList.remove('hero-viewer-open');
    };
  }, [open, reset]);

  // Native touch + mouse + wheel handlers.
  useEffect(() => {
    if (!open || !stageRef.current) return;
    const stage = stageRef.current;
    const dragTo = (x: number, y: number) => {
      const start = dragRef.current;
      if (!start) return;
      manualRotation.current = true;
      applyRot(start.rx - (y - start.y) * 0.5, start.ry + (x - start.x) * 0.5);
    };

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
        pinchRef.current = dist > 0 ? { dist, scale: scaleRef.current } : null;
        setDragging(false);
      }
    };
    const onTouchMove = (event: TouchEvent) => {
      if (event.touches.length === 1 && dragRef.current) {
        event.preventDefault();
        dragTo(event.touches[0].clientX, event.touches[0].clientY);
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
      if (dragRef.current) {
        dragTo(event.clientX, event.clientY);
        return;
      }
      // Keep the angle chosen by the user when the pointer moves after release.
      if (reducedMotion || manualRotation.current) return;
      const rect = stage.getBoundingClientRect();
      const inside = event.clientX >= rect.left && event.clientX <= rect.right
        && event.clientY >= rect.top && event.clientY <= rect.bottom;
      if (!inside) return;
      const px = (event.clientX - rect.left) / rect.width - 0.5;
      const py = (event.clientY - rect.top) / rect.height - 0.5;
      applyRot(-py * 14, px * 18);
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

  const onBackdrop = (event: React.MouseEvent<HTMLDialogElement>) => {
    if (event.target === event.currentTarget) closeViewer();
  };

  return (
    <>
      <button
        ref={triggerRef}
        type="button"
        className="hero-view-btn"
        aria-haspopup="dialog"
        onClick={openViewer}
      >
        <Move3d size={16}/>
        <span>View in 3D</span>
      </button>
      {open && createPortal(
        <dialog
          ref={dialogRef}
          className="hero-viewer"
          aria-label="3D image viewer"
          aria-describedby={hintId}
          data-lenis-prevent
          onClick={onBackdrop}
          onCancel={closeViewer}
          onKeyDown={onKey}
        >
          <div className="hero-viewer-shell">
            <div className="hero-viewer-top">
              <div className="hero-viewer-caption" aria-hidden="true">
                <Move3d size={22} aria-hidden="true"/>
                <span>{alt || 'Haviss 3D Metrology'}</span>
              </div>
              <button type="button" className="hero-viewer-close" onClick={closeViewer} aria-label="Close viewer" title="Close (Esc)"><X size={22}/></button>
            </div>
            <div
              className={`hero-viewer-stage${dragging ? ' is-dragging' : ''}`}
              ref={stageRef}
            >
              <div
                className="hero-viewer-image"
                style={{ transform: `rotateX(${rot.x}deg) rotateY(${rot.y}deg) scale(${scale})` }}
              >
                <img src={src} alt={alt} draggable={false}/>
                <div className="hero-viewer-shine" aria-hidden="true"/>
              </div>
            </div>
            <div className="hero-viewer-tools">
              <div className="hero-viewer-controls" role="group" aria-label="Photo controls">
                <button type="button" className="hero-viewer-ctrl hero-viewer-zoom" onClick={zoomOut} aria-label="Zoom out" title="Zoom out (−)"><Minus size={19}/></button>
                <span className="hero-viewer-percent">{Math.round(scale * 100)}%</span>
                <button type="button" className="hero-viewer-ctrl hero-viewer-zoom" onClick={zoomIn} aria-label="Zoom in" title="Zoom in (+)"><Plus size={19}/></button>
                <button type="button" className="hero-viewer-ctrl hero-viewer-reset" onClick={reset} aria-label="Reset view" title="Reset view (R)"><RotateCcw size={16}/>Reset</button>
              </div>
              <div className="hero-viewer-hint" id={hintId}>
                <span>Drag to rotate</span>
                <span className="hero-viewer-mouse">Scroll to zoom</span>
                <span className="hero-viewer-touch">Pinch to zoom</span>
                <span className="hero-viewer-keys">Arrow keys to tilt</span>
              </div>
            </div>
          </div>
        </dialog>,
        document.body,
      )}
    </>
  );
}
