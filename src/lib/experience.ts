import { useEffect } from 'react';
import type Lenis from 'lenis';

/*
 * The "3D experience" layer for existing markup:
 *  - cards tilt in 3D under the pointer, with a moving light glare (buttons get a magnetic pull)
 *  - an opened card lifts toward the viewer while the page transition plays
 *  - a probe-style cursor ring with a contact ripple on click
 *  - smooth inertial scrolling (Lenis) on mouse/trackpad devices
 * Touch devices keep native behaviour; everything is skipped for prefers-reduced-motion.
 */

const matches = (query: string) => typeof window !== 'undefined' && window.matchMedia(query).matches;
export const prefersReducedMotion = () => matches('(prefers-reduced-motion: reduce)');
const finePointer = () => matches('(hover: hover) and (pointer: fine)');
const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));

export const TILT_SELECTOR = [
  // Home
  '.service-card', '.brand-chips > a', '.industry-grid > a', '.equipment-feature', '.equipment-option', '.value-item',
  '.why-item', '.process-grid > div', '.photo-gallery figure', '.home-split-image', '.training-image', '.advantage-list li',
  // Inner pages
  '.service-directory-card', '.related-grid > a', '.product-category-card', '.equipment-card', '.resource-card',
  '.contact-direct-grid > a', '.scope-grid article', '.inner-value-grid > *', '.brand-service-list article', '.list-columns article',
  // Shared
  '.footer-brands a', '.button',
].join(',');

/* ------------------------------------------------------------------ smooth scrolling */
let lenis: Lenis | null = null;

export function scrollToTop(smooth = false) {
  if (lenis) { lenis.scrollTo(0, { immediate: !smooth, force: true }); return; }
  window.scrollTo({ top: 0, behavior: smooth && !prefersReducedMotion() ? 'smooth' : 'auto' });
}

export function scrollToElement(el: HTMLElement) {
  if (lenis) { lenis.scrollTo(el, { offset: -96, force: true }); return; }
  el.scrollIntoView();
}

function useSmoothScroll() {
  useEffect(() => {
    if (!finePointer() || prefersReducedMotion()) return;
    let cancelled = false;
    let instance: Lenis | null = null;
    import('lenis').then(({ default: LenisClass }) => {
      if (cancelled) return;
      instance = new LenisClass({
        autoRaf: true,
        lerp: 0.12,
        anchors: { offset: -96 },
        allowNestedScroll: true,
        prevent: node => node.matches?.('textarea, select, [data-lenis-prevent], [data-lenis-prevent] *') ?? false,
      });
      lenis = instance;
    }).catch(() => {});
    return () => {
      cancelled = true;
      instance?.destroy();
      if (lenis === instance) lenis = null;
    };
  }, []);
}

/* ------------------------------------------------------------------ 3D tilt + glare */
const TILT_VARS = ['--tilt-x', '--tilt-y', '--tilt-xn', '--tilt-yn', '--glare-x', '--glare-y', '--mag-x', '--mag-y'];

function useTilt() {
  useEffect(() => {
    if (!finePointer() || prefersReducedMotion()) return;
    let active: HTMLElement | null = null;
    let frame = 0;
    let last: PointerEvent | null = null;

    const release = (el: HTMLElement) => {
      el.classList.remove('is-tilting');
      TILT_VARS.forEach(v => el.style.removeProperty(v));
    };
    const update = () => {
      frame = 0;
      const e = last;
      if (!e) return;
      const hit = e.target instanceof Element ? e.target.closest<HTMLElement>(TILT_SELECTOR) : null;
      if (hit !== active) { if (active) release(active); active = hit; }
      const el = active;
      if (!el || el.dataset.reveal === 'pending' || el.dataset.reveal === 'in' || el.hasAttribute('data-launch')) return;
      if (!el.classList.contains('tilt-ready')) {
        el.classList.add('tilt-ready');
        if (getComputedStyle(el).position === 'static') el.classList.add('tilt-pos');
      }
      const r = el.getBoundingClientRect();
      const px = clamp((e.clientX - r.left) / r.width);
      const py = clamp((e.clientY - r.top) / r.height);
      const max = el.classList.contains('button') ? 9 : r.width > 560 ? 4 : r.width > 340 ? 6.5 : 9;
      const tx = (0.5 - py) * max;
      const ty = (px - 0.5) * max;
      const s = el.style;
      s.setProperty('--tilt-x', `${tx.toFixed(2)}deg`);
      s.setProperty('--tilt-y', `${ty.toFixed(2)}deg`);
      s.setProperty('--tilt-xn', tx.toFixed(2));
      s.setProperty('--tilt-yn', ty.toFixed(2));
      s.setProperty('--glare-x', `${(px * 100).toFixed(1)}%`);
      s.setProperty('--glare-y', `${(py * 100).toFixed(1)}%`);
      s.setProperty('--mag-x', `${((px - 0.5) * 8).toFixed(1)}px`);
      s.setProperty('--mag-y', `${((py - 0.5) * 6).toFixed(1)}px`);
      el.classList.add('is-tilting');
    };
    const onMove = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse') return;
      last = e;
      if (!frame) frame = requestAnimationFrame(update);
    };
    const reset = () => { if (active) release(active); active = null; last = null; };
    const onOut = (e: PointerEvent) => { if (!e.relatedTarget) reset(); };

    document.addEventListener('pointermove', onMove, { passive: true });
    document.addEventListener('pointerout', onOut, { passive: true });
    window.addEventListener('scroll', reset, { passive: true });
    window.addEventListener('blur', reset);
    return () => {
      cancelAnimationFrame(frame);
      reset();
      document.removeEventListener('pointermove', onMove);
      document.removeEventListener('pointerout', onOut);
      window.removeEventListener('scroll', reset);
      window.removeEventListener('blur', reset);
    };
  }, []);
}

/* ------------------------------------------------------------------ opened card lifts toward the viewer */
function useLaunch() {
  useEffect(() => {
    if (prefersReducedMotion()) return;
    const onClick = (e: MouseEvent) => {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const link = e.target instanceof Element ? e.target.closest<HTMLAnchorElement>('a[href]') : null;
      if (!link || link.target === '_blank' || link.hasAttribute('download')) return;
      const url = new URL(link.href, window.location.href);
      if (url.origin !== window.location.origin || url.pathname === window.location.pathname) return;
      const card = link.matches(TILT_SELECTOR) ? link : link.closest<HTMLElement>(TILT_SELECTOR);
      if (!card || card.classList.contains('button') || !card.closest('main')) return;
      card.classList.remove('is-tilting');
      card.setAttribute('data-launch', '');
    };
    document.addEventListener('click', onClick, true);
    return () => document.removeEventListener('click', onClick, true);
  }, []);
}

/* ------------------------------------------------------------------ probe cursor */
const INTERACTIVE = 'a[href], button, summary, label, select, [role="button"], input[type="checkbox"], input[type="radio"], input[type="submit"]';

function useProbeCursor() {
  useEffect(() => {
    if (!finePointer() || prefersReducedMotion()) return;
    const root = document.createElement('div');
    root.className = 'probe-cursor';
    root.setAttribute('aria-hidden', 'true');
    const ring = document.createElement('i');
    const dot = document.createElement('b');
    const label = document.createElement('span');
    ring.appendChild(label);
    root.append(ring, dot);
    document.body.appendChild(root);
    document.documentElement.classList.add('has-probe-cursor');

    let x = -200, y = -200, rx = x, ry = y, raf = 0, visible = false;
    const loop = () => {
      rx += (x - rx) * 0.2;
      ry += (y - ry) * 0.2;
      ring.style.transform = `translate3d(${rx.toFixed(1)}px, ${ry.toFixed(1)}px, 0)`;
      raf = Math.abs(x - rx) + Math.abs(y - ry) > 0.2 ? requestAnimationFrame(loop) : 0;
    };
    const stateFor = (t: Element | null) => {
      if (!t) return '';
      if (t.closest('.hero-3d-canvas')) return 'drag';
      if (t.closest('input:not([type="checkbox"]):not([type="radio"]):not([type="submit"]), textarea')) return 'text';
      const link = t.closest('a[href]');
      if (link && !link.classList.contains('button') && (link.matches(TILT_SELECTOR) || link.closest(TILT_SELECTOR))) return 'view';
      if (t.closest(INTERACTIVE)) return 'link';
      return '';
    };
    const apply = (state: string) => {
      if (root.dataset.state === state) return;
      root.dataset.state = state;
      label.textContent = state === 'drag' ? 'DRAG' : state === 'view' ? 'VIEW' : '';
    };
    // The page can change under a still pointer (scrolling, a new page after a click), so look again.
    let recheck = 0;
    const timers = new Set<number>();
    const refresh = () => { recheck = 0; if (visible) apply(stateFor(document.elementFromPoint(x, y))); };
    const scheduleRefresh = () => { if (!recheck) recheck = requestAnimationFrame(refresh); };
    const refreshLater = () => {
      for (const ms of [450, 950, 1600]) {
        const id = window.setTimeout(() => { timers.delete(id); scheduleRefresh(); }, ms);
        timers.add(id);
      }
    };
    const onMove = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse') return;
      x = e.clientX; y = e.clientY;
      if (!visible) { visible = true; rx = x; ry = y; root.classList.add('is-visible'); }
      dot.style.transform = `translate3d(${x}px, ${y}px, 0)`;
      apply(stateFor(e.target instanceof Element ? e.target : null));
      if (!raf) raf = requestAnimationFrame(loop);
    };
    const onDown = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse') return;
      root.classList.add('is-down');
      const ripple = document.createElement('span');
      ripple.className = 'probe-ripple';
      ripple.setAttribute('aria-hidden', 'true');
      ripple.style.left = `${e.clientX}px`;
      ripple.style.top = `${e.clientY}px`;
      document.body.appendChild(ripple);
      window.setTimeout(() => ripple.remove(), 700);
    };
    const onUp = () => root.classList.remove('is-down');
    const onOut = (e: PointerEvent) => { if (!e.relatedTarget) { visible = false; root.classList.remove('is-visible'); } };

    document.addEventListener('pointermove', onMove, { passive: true });
    document.addEventListener('pointerdown', onDown, { passive: true });
    document.addEventListener('pointerup', onUp, { passive: true });
    document.addEventListener('pointerout', onOut, { passive: true });
    document.addEventListener('click', refreshLater, { passive: true });
    window.addEventListener('popstate', refreshLater);
    window.addEventListener('scroll', scheduleRefresh, { passive: true });
    return () => {
      cancelAnimationFrame(raf);
      cancelAnimationFrame(recheck);
      timers.forEach(id => window.clearTimeout(id));
      document.removeEventListener('pointermove', onMove);
      document.removeEventListener('pointerdown', onDown);
      document.removeEventListener('pointerup', onUp);
      document.removeEventListener('pointerout', onOut);
      document.removeEventListener('click', refreshLater);
      window.removeEventListener('popstate', refreshLater);
      window.removeEventListener('scroll', scheduleRefresh);
      root.remove();
      document.documentElement.classList.remove('has-probe-cursor');
    };
  }, []);
}

/** Mounts every interaction of the 3D layer. Call once from the app shell. */
export function useExperience() {
  useSmoothScroll();
  useTilt();
  useLaunch();
  useProbeCursor();
}
