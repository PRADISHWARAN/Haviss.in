import { useEffect } from 'react';

/*
 * Progressive scroll-reveal for existing markup.
 * - Prerendered HTML stays fully visible: nothing is hidden until this runs in the browser.
 * - Only elements that are still below the fold are prepared, so nothing on screen flickers.
 * - Respects prefers-reduced-motion and browsers without IntersectionObserver.
 */
const REVEAL_SELECTORS = [
  // Home
  '.section-heading', '.intro-grid > div', '.value-item', '.service-card', '.brand-chips > a',
  '.retrofit-copy > *', '.retrofit-image', '.home-split > *', '.advantage-list li', '.photo-gallery figure',
  '.equipment-feature', '.equipment-option', '.why-item', '.industry-grid > a', '.training-split > *',
  '.process-grid > div', '.cta-inner > *',
  // Inner pages
  '.inner-section-heading', '.service-directory-card', '.scope-grid article', '.related-grid > a',
  '.product-category-card', '.equipment-card', '.resource-card', '.inner-value-grid > *', '.list-columns article',
  '.brand-service-list article', '.figure-pair figure', '.spec-grid', '.data-table-wrap', '.faq-list details',
  '.inner-split > *', '.split > *', '.card-grid > .card', '.address-grid > *', '.contact-direct-grid > a',
  '.quote-steps > *', '.inner-cta-content', '.inner-cta-actions', '.benefit-list li', '.curriculum-list > *',
  '.industries-detail-grid > *', '.training-objectives > *', '.inner-editorial-image', '.leadership-block',
  '.availability-panel', '.inspection-panel', '.performance-panel', '.diagnostic-panel', '.amc-panel',
  '.compatibility-panel', '.technical-system', '.image-credits article',
  // Footer
  '.footer-main > div', '.footer-brands',
].join(',');

const STAGGER_MS = 40;
const MAX_STAGGER = 6;

function prepare(observer: IntersectionObserver) {
  const fold = window.innerHeight * 0.92;
  document.querySelectorAll<HTMLElement>(REVEAL_SELECTORS).forEach(el => {
    if (el.dataset.reveal === 'pending') { observer.observe(el); return; }
    if (el.dataset.reveal) return;
    // Skip nested matches so a container and its child are not both animated.
    if (el.parentElement?.closest('[data-reveal="pending"]')) { el.dataset.reveal = 'skip'; return; }
    if (el.getBoundingClientRect().top < fold) { el.dataset.reveal = 'done'; return; }
    const siblings = el.parentElement ? Array.from(el.parentElement.children) : [el];
    const index = Math.min(siblings.indexOf(el) % MAX_STAGGER, MAX_STAGGER);
    el.style.setProperty('--reveal-delay', `${Math.max(index, 0) * STAGGER_MS}ms`);
    el.dataset.reveal = 'pending';
    observer.observe(el);
  });
}

/** Sets up reveal-on-scroll for the page currently in the document. Returns the cleanup. */
export function setupReveal(): () => void {
    if (typeof window === 'undefined' || !('IntersectionObserver' in window)) return () => {};
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return () => {};
    const reveal = (el: HTMLElement) => {
      el.dataset.reveal = 'in';
      observer.unobserve(el);
      // Afterwards hand the element back to its own hover transitions.
      const delay = parseInt(el.style.getPropertyValue('--reveal-delay'), 10) || 0;
      window.setTimeout(() => { el.dataset.reveal = 'done'; el.style.removeProperty('--reveal-delay'); }, 1000 + delay);
    };
    // Waiting elements sit lower and deeper than their real place, so react to their first pixel.
    const observer = new IntersectionObserver(entries => {
      entries.forEach(entry => { if (entry.isIntersecting) reveal(entry.target as HTMLElement); });
    }, { rootMargin: '0px 0px -3% 0px', threshold: 0 });
    // At the very end of a page the last elements cannot scroll any higher: show them there.
    let endFrame = 0;
    const onScroll = () => {
      if (endFrame) return;
      endFrame = requestAnimationFrame(() => {
        endFrame = 0;
        if (window.scrollY + window.innerHeight < document.documentElement.scrollHeight - 8) return;
        document.querySelectorAll<HTMLElement>('[data-reveal="pending"]').forEach(el => {
          if (el.getBoundingClientRect().top < window.innerHeight + 160) reveal(el);
        });
      });
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    const frame = requestAnimationFrame(() => prepare(observer));
    // Content published from Supabase can arrive a little later.
    const late = window.setTimeout(() => prepare(observer), 900);
    return () => {
      cancelAnimationFrame(frame); cancelAnimationFrame(endFrame); window.clearTimeout(late); observer.disconnect();
      window.removeEventListener('scroll', onScroll);
      // Elements that outlive this page (header, footer, CTA) must never stay hidden:
      // release anything still waiting so the next page can re-evaluate it.
      document.querySelectorAll<HTMLElement>('[data-reveal="pending"]').forEach(el => {
        delete el.dataset.reveal; el.style.removeProperty('--reveal-delay');
      });
    };
}

export function useScrollReveal(pathname: string) {
  useEffect(() => setupReveal(), [pathname]);
}

/** Tracks scroll for the header shadow, the reading progress bar and the back-to-top button. */
export function useScrollState(onChange: (state: { scrolled: boolean; progress: number; showTop: boolean }) => void) {
  useEffect(() => {
    let frame = 0;
    const update = () => {
      frame = 0;
      const max = document.documentElement.scrollHeight - window.innerHeight;
      const y = window.scrollY;
      onChange({ scrolled: y > 8, progress: max > 0 ? Math.min(y / max, 1) : 0, showTop: y > 700 });
    };
    const onScroll = () => { if (!frame) frame = requestAnimationFrame(update); };
    update();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    return () => { window.removeEventListener('scroll', onScroll); window.removeEventListener('resize', onScroll); if (frame) cancelAnimationFrame(frame); };
  }, [onChange]);
}
