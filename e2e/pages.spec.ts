import { test, expect } from '@playwright/test';
import { publicRoutes, settle, watchErrors } from './helpers';

// Every public page, on desktop and mobile: loads cleanly, has sound SEO basics and a sound layout.
test.use({ reducedMotion: 'reduce' });

for (const route of publicRoutes) {
  test(`page ${route}`, async ({ page }) => {
    const errors = watchErrors(page);
    const response = await page.goto(route);
    expect(response?.status(), 'HTTP status').toBe(200);
    await settle(page);

    const info = await page.evaluate(() => {
      const meta = (sel: string) => document.querySelector(sel)?.getAttribute('content') || '';
      const width = document.documentElement.clientWidth;
      return {
        lang: document.documentElement.lang,
        title: document.title,
        description: meta('meta[name="description"]'),
        canonical: document.querySelector('link[rel="canonical"]')?.getAttribute('href') || '',
        ogImage: meta('meta[property="og:image"]'),
        robots: meta('meta[name="robots"]'),
        h1: Array.from(document.querySelectorAll('h1')).map(h => h.textContent?.trim()),
        headingJumps: Array.from(document.querySelectorAll('main h1, main h2, main h3, main h4')).reduce<{ prev: number; jumps: string[] }>((acc, h) => {
          const level = Number(h.tagName[1]);
          if (acc.prev && level > acc.prev + 1) acc.jumps.push(`${h.tagName} "${h.textContent?.trim().slice(0, 40)}" after H${acc.prev}`);
          acc.prev = level; return acc;
        }, { prev: 0, jumps: [] }).jumps,
        missingAlt: Array.from(document.images).filter(i => !i.hasAttribute('alt')).map(i => i.src),
        brokenImages: Array.from(document.images).filter(i => i.complete && i.naturalWidth === 0).map(i => i.currentSrc || i.src),
        overflow: document.documentElement.scrollWidth - width,
        structuredData: Array.from(document.querySelectorAll('script[type="application/ld+json"]')).map(s => { try { JSON.parse(s.textContent || ''); return true; } catch { return false; } }),
        unsafeBlank: Array.from(document.querySelectorAll('a[target="_blank"]')).filter(a => !/noopener|noreferrer/.test(a.getAttribute('rel') || '')).map(a => a.getAttribute('href')),
        smallTapTargets: window.innerWidth < 600 ? Array.from(document.querySelectorAll<HTMLElement>('main a, main button, .mobile-contact a')).filter(el => {
          const r = el.getBoundingClientRect(); const style = getComputedStyle(el);
          return r.width > 0 && r.height > 0 && style.display !== 'inline' && (r.height < 24 || r.width < 24);
        }).map(el => `${el.tagName.toLowerCase()} "${el.textContent?.trim().slice(0, 30)}" ${Math.round(el.getBoundingClientRect().width)}×${Math.round(el.getBoundingClientRect().height)}`) : [],
      };
    });

    expect.soft(info.lang, '<html lang>').toBeTruthy();
    expect.soft(info.h1.length, `exactly one H1 (found: ${info.h1.join(' | ')})`).toBe(1);
    expect.soft(info.title.length, `title length: "${info.title}"`).toBeGreaterThanOrEqual(15);
    expect.soft(info.title.length, `title length: "${info.title}"`).toBeLessThanOrEqual(70);
    expect.soft(info.description.length, `description length: "${info.description}"`).toBeGreaterThanOrEqual(70);
    expect.soft(info.description.length, `description length: "${info.description}"`).toBeLessThanOrEqual(170);
    expect.soft(info.canonical, 'absolute canonical URL').toMatch(/^https:\/\//);
    expect.soft(info.ogImage, 'og:image').toMatch(/^https?:\/\//);
    expect.soft(info.robots, 'indexable').not.toContain('noindex');
    expect.soft(info.structuredData.every(Boolean) && info.structuredData.length > 0, 'valid JSON-LD').toBe(true);
    expect.soft(info.headingJumps, 'heading levels should not skip (e.g. H2 → H4)').toEqual([]);
    expect.soft(info.missingAlt, 'images without alt').toEqual([]);
    expect.soft(info.brokenImages, 'broken images').toEqual([]);
    expect.soft(info.overflow, 'horizontal overflow (px)').toBeLessThanOrEqual(1);
    expect.soft(info.unsafeBlank, 'target=_blank links without rel=noopener').toEqual([]);
    expect.soft(info.smallTapTargets, 'tap targets smaller than 24×24 px on mobile').toEqual([]);
    expect.soft(errors, 'browser errors').toEqual([]);
  });
}

test('unknown URL shows the not-found page and is not indexed', async ({ page }) => {
  await page.goto('/this-page-does-not-exist');
  await expect(page.locator('h1')).toHaveCount(1);
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', /noindex/);
});

test('sitemap and robots.txt list the public pages', async ({ request }) => {
  const robots = await (await request.get('/robots.txt')).text();
  expect(robots).toMatch(/Sitemap:/i);
  const sitemap = await (await request.get('/sitemap.xml')).text();
  const listed = Array.from(sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)).map(m => new URL(m[1]).pathname.replace(/\/$/, '') || '/');
  const missing = publicRoutes.filter(r => !['/privacy', '/image-credits'].includes(r) && !listed.includes(r));
  expect(missing, 'public routes missing from sitemap.xml').toEqual([]);
});
