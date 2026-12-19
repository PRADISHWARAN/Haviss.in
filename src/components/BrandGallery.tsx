import { useCallback, useEffect, useRef, useState, type MouseEvent as ReactMouseEvent, type TouchEvent as ReactTouchEvent } from 'react';
import { createPortal } from 'react-dom';
import { X, ChevronLeft, ChevronRight } from 'lucide-react';
import type { BrandPhoto } from '../data/brand-photos';

/*
 * Brand photo gallery with lightbox.
 * - Hidden entirely when no photos: brand pages without a curated set render nothing here.
 * - Click/tap/Enter opens the lightbox at that photo.
 * - Keyboard: ArrowLeft / ArrowRight / Escape.
 * - Touch: swipe left/right to navigate; swipe down to close.
 * - Focus is restored to the triggering tile on close.
 * - Reduced motion: animations suppressed via CSS.
 */
type Props = { brand: string; photos: BrandPhoto[] };

export default function BrandGallery({ brand, photos }: Props) {
  const [openAt, setOpenAt] = useState<number | null>(null);
  const triggers = useRef<Array<HTMLButtonElement | null>>([]);
  const lastTrigger = useRef<HTMLElement | null>(null);

  const open = useCallback((index: number) => {
    lastTrigger.current = triggers.current[index] ?? null;
    setOpenAt(index);
  }, []);
  const close = useCallback(() => {
    setOpenAt(null);
    window.setTimeout(() => lastTrigger.current?.focus(), 30);
  }, []);

  if (!photos.length) return null;

  return (
    <>
      <div className="brand-gallery">
        {photos.map((photo, index) => (
          <figure key={photo.src}>
            <button
              type="button"
              ref={el => { triggers.current[index] = el; }}
              className="gallery-tile"
              aria-label={`${photo.caption || photo.alt} Open photograph ${index + 1} of ${photos.length}`}
              aria-haspopup="dialog"
              onClick={() => open(index)}
            >
              <img src={photo.thumb || photo.src} alt={photo.alt} loading="lazy"/>
              {photo.caption && <figcaption>{photo.caption}</figcaption>}
            </button>
          </figure>
        ))}
      </div>
      {openAt !== null && (
        <Lightbox
          photos={photos}
          startAt={openAt}
          brand={brand}
          onClose={close}
        />
      )}
    </>
  );
}

function Lightbox({ photos, startAt, brand, onClose }: { photos: BrandPhoto[]; startAt: number; brand: string; onClose: () => void }) {
  const [index, setIndex] = useState(startAt);
  const prev = useCallback(() => setIndex(i => (i - 1 + photos.length) % photos.length), [photos.length]);
  const next = useCallback(() => setIndex(i => (i + 1) % photos.length), [photos.length]);

  useEffect(() => {
    document.documentElement.classList.add('lightbox-open');
    return () => document.documentElement.classList.remove('lightbox-open');
  }, []);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
      else if (event.key === 'ArrowLeft') prev();
      else if (event.key === 'ArrowRight') next();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose, prev, next]);

  const touch = useRef<{ x: number; y: number } | null>(null);
  const onTouchStart = (event: ReactTouchEvent<HTMLDivElement>) => {
    const t = event.touches[0];
    touch.current = { x: t.clientX, y: t.clientY };
  };
  const onTouchEnd = (event: ReactTouchEvent<HTMLDivElement>) => {
    if (!touch.current) return;
    const t = event.changedTouches[0];
    const dx = t.clientX - touch.current.x;
    const dy = t.clientY - touch.current.y;
    touch.current = null;
    if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy)) {
      if (dx < 0) next(); else prev();
    } else if (dy > 90 && Math.abs(dx) < 60) {
      onClose();
    }
  };

  const onBackdropClick = (event: ReactMouseEvent<HTMLDivElement>) => {
    if (event.target === event.currentTarget) onClose();
  };

  const photo = photos[index];
  const content = (
    <div
      className="lightbox"
      role="dialog"
      aria-modal="true"
      aria-label={`${brand} photograph ${index + 1} of ${photos.length}`}
      onClick={onBackdropClick}
    >
      <button type="button" className="lightbox-close" aria-label="Close" onClick={onClose}><X size={20}/></button>
      <div className="lightbox-stage">
        <div
          className="lightbox-frame"
          onTouchStart={onTouchStart}
          onTouchEnd={onTouchEnd}
        >
          {photos.length > 1 && (
            <button type="button" className="lightbox-btn lightbox-prev" aria-label="Previous photograph" onClick={prev}><ChevronLeft size={22}/></button>
          )}
          <img src={photo.src} alt={photo.alt} key={photo.src}/>
          {photos.length > 1 && (
            <button type="button" className="lightbox-btn lightbox-next" aria-label="Next photograph" onClick={next}><ChevronRight size={22}/></button>
          )}
        </div>
        <div className="lightbox-caption">
          <em>{brand} CMM</em>
          {photo.caption || photo.alt}
        </div>
        <div className="lightbox-counter">{String(index + 1).padStart(2, '0')} / {String(photos.length).padStart(2, '0')}</div>
      </div>
    </div>
  );

  if (typeof document === 'undefined') return null;
  return createPortal(content, document.body);
}
