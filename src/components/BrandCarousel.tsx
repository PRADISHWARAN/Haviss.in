import { useEffect, useRef, useState, type CSSProperties, type KeyboardEvent } from 'react';
import { Link } from 'react-router-dom';
import { ArrowUpRight, ChevronLeft, ChevronRight, Pause, Play } from 'lucide-react';
import { brands } from '../data/content';
import { heroPhotoFor } from '../data/brand-photos';
import './brand-carousel.css';

const AUTOPLAY_MS = 7000;
const DRAG_THRESHOLD = 48;
const wrap = (index: number) => (index + brands.length) % brands.length;

export default function BrandCarousel() {
  const [index, setIndex] = useState(0);
  const [canAutoplay, setCanAutoplay] = useState(false);
  const [paused, setPaused] = useState(false);
  const [hovered, setHovered] = useState(false);
  const dragStart = useRef<number | null>(null);
  const swiped = useRef(false);
  const cards = useRef<(HTMLAnchorElement | null)[]>([]);
  const dots = useRef<(HTMLButtonElement | null)[]>([]);

  // Touch and reduced-motion users advance at their own pace.
  useEffect(() => {
    const query = window.matchMedia('(hover: hover) and (prefers-reduced-motion: no-preference) and (min-width: 360px)');
    const update = () => setCanAutoplay(query.matches);
    update();
    query.addEventListener('change', update);
    return () => query.removeEventListener('change', update);
  }, []);

  const playing = canAutoplay && !paused && !hovered;
  useEffect(() => {
    if (!playing) return;
    const timer = window.setInterval(() => setIndex(i => wrap(i + 1)), AUTOPLAY_MS);
    return () => window.clearInterval(timer);
  }, [playing]);

  const select = (i: number) => {
    setPaused(true);
    setIndex(wrap(i));
  };

  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
    event.preventDefault();
    const target = wrap(index + (event.key === 'ArrowRight' ? 1 : -1));
    select(target);
    if (event.target === dots.current[index]) dots.current[target]?.focus({ preventScroll: true });
    if (event.target === cards.current[index]) cards.current[target]?.focus({ preventScroll: true });
  };

  return (
    <section className="brand-carousel-section section" aria-label="CMM brands we support" aria-roledescription="carousel">
      <div className="container">
        <header className="brand-carousel-head">
          <div>
            <span className="eyebrow"><span/>CMM BRANDS WE SUPPORT</span>
            <h2>Manual and <span className="muted-heading">DCC CMMs</span></h2>
          </div>
          <div>
            <p>We service, calibrate and retrofit machines from {brands.length} brands.</p>
            <Link className="text-link" to="/cmm-brands">See all brands <ArrowUpRight size={18}/></Link>
          </div>
        </header>

        <div
          onMouseEnter={() => setHovered(true)}
          onMouseLeave={() => setHovered(false)}
          onFocus={event => { if (event.target.matches(':focus-visible')) setPaused(true); }}
          onKeyDown={onKeyDown}
        >
          <div className="brand-carousel">
            <button type="button" className="brand-carousel-nav brand-carousel-prev" aria-label="Previous brand" onClick={() => select(index - 1)}>
              <ChevronLeft size={22}/>
            </button>

            <div
              className="brand-carousel-stage"
              onPointerDown={event => {
                if (!event.isPrimary || event.button !== 0) return;
                swiped.current = false;
                dragStart.current = event.clientX;
                (event.target as Element).setPointerCapture(event.pointerId);
              }}
              onPointerCancel={() => { dragStart.current = null; }}
              onPointerUp={event => {
                if (!event.isPrimary || dragStart.current === null) return;
                const dx = event.clientX - dragStart.current;
                dragStart.current = null;
                if (Math.abs(dx) < DRAG_THRESHOLD) return;
                swiped.current = true;
                select(index + (dx < 0 ? 1 : -1));
              }}
            >
              {brands.map((brand, i) => {
                // Shortest signed offset makes the fan wrap in both directions.
                let offset = i - index;
                if (offset > brands.length / 2) offset -= brands.length;
                if (offset < -brands.length / 2) offset += brands.length;
                const depth = Math.abs(offset);
                const photo = heroPhotoFor(brand.slug);
                const image = photo?.thumb || photo?.src || brand.image;
                return (
                  <Link
                    key={brand.slug}
                    ref={el => { cards.current[i] = el; }}
                    to={`/cmm-brands/${brand.slug}`}
                    className={`brand-card${depth === 0 ? ' is-active' : ''}${depth > 2 ? ' is-far' : ''}`}
                    aria-current={depth === 0 ? 'true' : undefined}
                    style={{ '--offset': offset, '--depth': depth, zIndex: brands.length - depth } as CSSProperties}
                    tabIndex={depth === 0 ? 0 : -1}
                    onClick={event => {
                      // A swipe can dispatch a click on the card underneath it.
                      if (swiped.current && event.detail) {
                        event.preventDefault();
                      } else if (depth !== 0) {
                        event.preventDefault();
                        select(i);
                      }
                    }}
                    draggable={false}
                  >
                    {image
                      ? <img src={image} alt="" loading="lazy" draggable={false}/>
                      : <div className="brand-card-fallback" aria-hidden="true">{brand.name.slice(0, 2).toUpperCase()}</div>
                    }
                    <div className="brand-card-body">
                      <strong>{brand.name}</strong>
                      <small>CMM SERVICES</small>
                    </div>
                    <span className="brand-card-arrow"><ArrowUpRight size={19}/></span>
                  </Link>
                );
              })}
            </div>

            <button type="button" className="brand-carousel-nav brand-carousel-next" aria-label="Next brand" onClick={() => select(index + 1)}>
              <ChevronRight size={22}/>
            </button>
          </div>

          <div className="brand-carousel-dots" role="group" aria-label="Brand selector">
            {brands.map((brand, i) => (
              <button
                key={brand.slug}
                ref={el => { dots.current[i] = el; }}
                type="button"
                aria-current={i === index ? 'true' : undefined}
                aria-label={brand.name}
                tabIndex={i === index ? 0 : -1}
                className={`brand-carousel-dot${i === index ? ' is-active' : ''}`}
                onClick={() => select(i)}
              />
            ))}
            {canAutoplay && (
              <button
                type="button"
                className="brand-carousel-toggle"
                aria-label={paused ? 'Play carousel' : 'Pause carousel'}
                onClick={() => setPaused(!paused)}
              >
                {paused ? <Play size={14}/> : <Pause size={14}/>}
              </button>
            )}
          </div>
          <p className="brand-carousel-active" aria-live={playing ? 'off' : 'polite'}>
            <em>{brands[index].name}</em> · {brands[index].note}
          </p>
        </div>
      </div>
    </section>
  );
}
