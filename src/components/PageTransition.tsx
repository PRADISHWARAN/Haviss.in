import { useEffect, useLayoutEffect, useRef, type ReactNode } from 'react';
import { AnimatePresence, LazyMotion, MotionConfig, m, type Variants } from 'framer-motion';
import { useLocation } from 'react-router-dom';
import { setupReveal } from '../lib/motion';
import { prefersReducedMotion, scrollToElement, scrollToTop } from '../lib/experience';

/*
 * 3D page transitions: the current page tilts back into depth while a laser line scans the
 * screen, then the next page swings forward into place. The first page is never animated, so
 * the prerendered HTML is shown as-is, and the wrapper rests at `transform: none` so sticky and
 * fixed elements behave normally between transitions.
 */
const useIsoLayoutEffect = typeof window === 'undefined' ? useEffect : useLayoutEffect;
const TRANSITIONING = 'is-page-transitioning';
const loadFeatures = () => import('../lib/motion-features').then(mod => mod.default);

const variants: Variants = {
  initial: { opacity: 0, rotateY: -10, rotateX: 5, z: -260, y: 34, scale: 0.97 },
  enter: {
    opacity: 1, rotateY: 0, rotateX: 0, z: 0, y: 0, scale: 1,
    transition: { duration: 0.85, ease: [0.16, 1, 0.3, 1], opacity: { duration: 0.45, ease: 'easeOut' } },
  },
  // The page visibly swings back into depth first, and only then fades.
  exit: {
    opacity: 0, rotateY: 11, rotateX: -5, z: -420, scale: 0.93,
    transition: { duration: 0.5, ease: [0.45, 0, 0.75, 0.25], opacity: { duration: 0.3, delay: 0.2, ease: 'easeIn' } },
  },
};

/** Pivot the 3D motion around the middle of what is currently on screen. */
function setOrigin() {
  const main = document.getElementById('main');
  if (!main) return;
  const top = main.getBoundingClientRect().top + window.scrollY;
  const y = Math.max(0, window.scrollY + window.innerHeight * 0.45 - top);
  main.style.setProperty('--page-origin-y', `${Math.round(y)}px`);
}

function spawnScan() {
  if (prefersReducedMotion()) return;
  const scan = document.createElement('div');
  scan.className = 'route-scan';
  scan.setAttribute('aria-hidden', 'true');
  document.body.appendChild(scan);
  window.setTimeout(() => scan.remove(), 1300);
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
    setOrigin();
    document.documentElement.classList.add(TRANSITIONING);
    spawnScan();
    window.clearTimeout(safety.current);
    safety.current = window.setTimeout(() => document.documentElement.classList.remove(TRANSITIONING), 2400);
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
