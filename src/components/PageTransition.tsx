import { useEffect, useLayoutEffect, useRef, type ReactNode } from 'react';
import { AnimatePresence, LazyMotion, MotionConfig, m, type Variants } from 'framer-motion';
import { useLocation } from 'react-router-dom';
import { setupReveal } from '../lib/motion';
import { scrollToElement, scrollToTop } from '../lib/experience';

/*
 * Page transitions.
 *
 * Previous design tilted the current page backward from the user's scroll
 * position while a red laser line scanned the screen. When the user was deep
 * in a long page (e.g. the home page) and navigated, the tilt revealed empty
 * space below the content and the laser felt like a loading error. Replaced
 * with a fast scale + fade crossfade; the page is scrolled to the top
 * *before* the exit plays so the transition always starts from a predictable
 * frame. Still carries a subtle 3D feel (depth scale) without the awkward
 * pivot.
 */
const useIsoLayoutEffect = typeof window === 'undefined' ? useEffect : useLayoutEffect;
const TRANSITIONING = 'is-page-transitioning';
const loadFeatures = () => import('../lib/motion-features').then(mod => mod.default);

const variants: Variants = {
  initial: { opacity: 0, scale: 1.035, y: 12 },
  enter: {
    opacity: 1, scale: 1, y: 0,
    transition: { duration: 0.45, ease: [0.16, 1, 0.3, 1], opacity: { duration: 0.35, ease: 'easeOut' } },
  },
  exit: {
    opacity: 0, scale: 0.985, y: -8,
    transition: { duration: 0.22, ease: 'easeIn' },
  },
};

/** Pivot the scale around the vertical centre of the viewport so the scale
 *  always feels centred on screen, regardless of where the user scrolled
 *  before clicking. (Previously the pivot tracked scroll position, which
 *  caused awkward motion when leaving the bottom of a long page.) */
function setOrigin() {
  const main = document.getElementById('main');
  if (!main) return;
  const centerY = window.innerHeight / 2;
  main.style.setProperty('--page-origin-y', `${Math.round(centerY)}px`);
}

/** Runs once per page: scroll position and scroll-reveal for the page that just arrived. */
function PageShell({ children }: { children: ReactNode }) {
  useIsoLayoutEffect(() => {
    const { hash } = window.location;
    if (hash) {
      const timer = window.setTimeout(() => {
        const el = document.getElementById(decodeURIComponent(hash.slice(1)));
        if (el) scrollToElement(el);
      }, 120);
      return () => window.clearTimeout(timer);
    }
    scrollToTop();
  }, []);
  useEffect(() => setupReveal(), []);
  return <>{children}</>;
}

export function PageTransition({ children }: { children: ReactNode }) {
  const { pathname } = useLocation();
  const previous = useRef(pathname);
  const safety = useRef(0);

  useIsoLayoutEffect(() => {
    if (previous.current === pathname) return;
    previous.current = pathname;
    // Pages reached in-app play their entrance animations from the start.
    document.documentElement.style.setProperty('--boot-elapsed', '0ms');
    // Scroll to the top of the viewport *before* the current page starts
    // its exit animation. Keeping the outgoing page at the top avoids the
    // "tilt reveals empty space below" glitch that users saw when navigating
    // from the bottom of a long page like Home to About.
    scrollToTop();
    setOrigin();
    document.documentElement.classList.add(TRANSITIONING);
    window.clearTimeout(safety.current);
    safety.current = window.setTimeout(() => document.documentElement.classList.remove(TRANSITIONING), 1400);
  }, [pathname]);

  useEffect(() => () => window.clearTimeout(safety.current), []);

  return (
    <LazyMotion features={loadFeatures} strict>
      <MotionConfig reducedMotion="user">
        <AnimatePresence mode="wait" initial={false} onExitComplete={() => { scrollToTop(); setOrigin(); }}>
          <m.div
            key={pathname}
            className="page-3d"
            variants={variants}
            initial="initial"
            animate="enter"
            exit="exit"
            onAnimationComplete={definition => {
              if (definition !== 'enter') return;
              window.clearTimeout(safety.current);
              document.documentElement.classList.remove(TRANSITIONING);
            }}
          >
            <PageShell>{children}</PageShell>
          </m.div>
        </AnimatePresence>
      </MotionConfig>
    </LazyMotion>
  );
}
