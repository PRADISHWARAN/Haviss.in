import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowUpRight, ChevronLeft, ChevronRight } from 'lucide-react';
import { brands } from '../data/content';
import { heroPhotoFor } from '../data/brand-photos';

/*
 * Interactive 3D brand showcase.
 *
 * Replaces the static chip grid on the home page. All 13 supported brands
 * are arranged on a horizontal 3D stage: the current card sits upright in
 * the centre; the neighbours fan backward into depth with increasing tilt
 * and translucency. Swipe / drag or use the arrow buttons to move through
 * them. Auto-advances slowly while idle. Each card deep-links to its brand
 * page.
 *
 * Mobile-balanced: on narrow phones the carousel compresses to a tighter
 * spread so the current card still fills the screen. Reduced-motion
 * disables the auto-advance and simplifies transitions.
 */
const AUTOPLAY_MS = 4500;
const DRAG_THRESHOLD = 60;

export default function BrandCarousel() {
  const [index, setIndex] = useState(0);
  const [isNarrow, setIsNarrow] = useState(false);
  const drag = useRef<{ x: number } | null>(null);
  const touchRef = useRef<{ x: number } | null>(null);
  const idleRef = useRef<number>(0);
  const reducedMotion = typeof window !== 'undefined'
    && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const next = () => setIndex(i => (i + 1) % brands.length);
  const prev = () => setIndex(i => (i - 1 + brands.length) % brands.length);
  const go = (i: number) => setIndex((i + brands.length) % brands.length);

  // Track viewport width for mobile-lite spread
  useEffect(() => {
    const check = () => setIsNarrow(window.innerWidth < 720);
    check();
    window.addEventListener('resize', check);
    return () => window.removeEventListener('resize', check);
  }, []);

  // Autoplay when idle
  useEffect(() => {
    if (reducedMotion) return;
    window.clearTimeout(idleRef.current);
    idleRef.current = window.setTimeout(next, AUTOPLAY_MS);
    return () => window.clearTimeout(idleRef.current);
  }, [index, reducedMotion]);

  // Pause autoplay on hover (desktop)
  const stage = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = stage.current;
    if (!el) return;
    const pause = () => window.clearTimeout(idleRef.current);
    const resume = () => {
      if (reducedMotion) return;
      window.clearTimeout(idleRef.current);
      idleRef.current = window.setTimeout(next, AUTOPLAY_MS);
    };
    el.addEventListener('mouseenter', pause);
    el.addEventListener('mouseleave', resume);
    return () => {
      el.removeEventListener('mouseenter', pause);
      el.removeEventListener('mouseleave', resume);
    };
  }, [reducedMotion]);

  // Touch drag
  const onTouchStart = (event: React.TouchEvent) => {
    touchRef.current = { x: event.touches[0].clientX };
  };
  const onTouchEnd = (event: React.TouchEvent) => {
    if (!touchRef.current) return;
    const dx = event.changedTouches[0].clientX - touchRef.current.x;
    touchRef.current = null;
    if (Math.abs(dx) > DRAG_THRESHOLD) { dx < 0 ? next() : prev(); }
  };

  // Mouse drag
  const onMouseDown = (event: React.MouseEvent) => {
    drag.current = { x: event.clientX };
  };
  const onMouseUp = (event: React.MouseEvent) => {
    if (!drag.current) return;
    const dx = event.clientX - drag.current.x;
    drag.current = null;
    if (Math.abs(dx) > DRAG_THRESHOLD) { dx < 0 ? next() : prev(); }
  };

  const SPREAD_X  = isNarrow ? 55 : 95;   // px between neighbours
  const SPREAD_Z  = isNarrow ? -140 : -180;
  const SPREAD_ROT = isNarrow ? 22 : 28;  // degrees of fan

  return (
    <section className="brand-carousel-section section" aria-label="CMM brands we support">
      <div className="container">
        <header className="brand-carousel-head">
          <div>
            <span className="eyebrow"><span/>CMM BRANDS WE SUPPORT</span>
            <h2>Every make.<br/><span className="muted-heading">Manual and DCC.</span></h2>
          </div>
          <div>
            <p>Retrofit, service, calibration, AMC, software upgrade,<br/>relocation and used CMM buy &amp; sell — for all these brands.</p>
            <Link className="text-link" to="/cmm-brands">See all brands <ArrowUpRight size={18}/></Link>
          </div>
        </header>

        <div
          className="brand-carousel"
          ref={stage}
          onTouchStart={onTouchStart}
          onTouchEnd={onTouchEnd}
          onMouseDown={onMouseDown}
          onMouseUp={onMouseUp}
          onMouseLeave={() => { drag.current = null; }}
        >
          <button type="button" className="brand-carousel-nav brand-carousel-prev" aria-label="Previous brand" onClick={prev}>
            <ChevronLeft size={22}/>
          </button>

          <div className="brand-carousel-stage" role="group" aria-roledescription="carousel">
            {brands.map((brand, i) => {
              // Shortest signed offset so cards wrap cleanly left/right.
              let offset = i - index;
              if (offset > brands.length / 2) offset -= brands.length;
              if (offset < -brands.length / 2) offset += brands.length;
              const abs = Math.abs(offset);
              const visible = abs <= 3;
              const photo = heroPhotoFor(brand.slug);
              const transform = `
                translate3d(${offset * SPREAD_X}px, 0, ${abs === 0 ? 0 : SPREAD_Z - abs * 20}px)
                rotateY(${offset * -SPREAD_ROT * 0.4}deg)
                scale(${abs === 0 ? 1 : 0.86 - abs * 0.04})
              `;
              return (
                <Link
                  key={brand.slug}
                  to={`/cmm-brands/${brand.slug}`}
                  className={`brand-card${abs === 0 ? ' is-active' : ''}${visible ? '' : ' is-far'}`}
                  aria-label={`${brand.name} CMM services`}
                  aria-current={abs === 0 ? 'true' : undefined}
                  style={{ transform, zIndex: brands.length - abs, pointerEvents: abs === 0 ? 'auto' : 'auto' }}
                  tabIndex={abs === 0 ? 0 : -1}
                  onClick={event => {
                    if (abs !== 0) {
                      event.preventDefault();
                      go(i);
                    }
                  }}
                  draggable={false}
                >
                  {photo
                    ? <img src={photo.src} alt={photo.alt} loading="lazy" draggable={false}/>
                    : <div className="brand-card-fallback" aria-hidden="true">
                        <span>{brand.name.slice(0, 2).toUpperCase()}</span>
                      </div>
                  }
                  <div className="brand-card-body">
                    <strong>{brand.name}</strong>
                    <small>CMM SERVICES</small>
                  </div>
                  <span className="brand-card-arrow"><ArrowUpRight size={18}/></span>
                </Link>
              );
            })}
          </div>

          <button type="button" className="brand-carousel-nav brand-carousel-next" aria-label="Next brand" onClick={next}>
            <ChevronRight size={22}/>
          </button>
        </div>

        <div className="brand-carousel-dots" role="tablist" aria-label="Brand selector">
          {brands.map((brand, i) => (
            <button
              key={brand.slug}
              type="button"
              role="tab"
              aria-selected={i === index}
              aria-label={brand.name}
              className={`brand-carousel-dot${i === index ? ' is-active' : ''}`}
              onClick={() => go(i)}
            />
          ))}
        </div>
        <p className="brand-carousel-active" aria-live="polite">
          <em>{brands[index].name}</em> · {brands[index].note}
        </p>
      </div>
    </section>
  );
}
