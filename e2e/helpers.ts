import { buildSync } from 'esbuild';
import { createRequire } from 'node:module';
import { mkdirSync } from 'node:fs';
import { resolve } from 'node:path';
import type { Page } from '@playwright/test';

// The route list lives in src/lib/seo.ts, which reads Vite env values at import time.
// Bundle it for Node (as scripts/browser-check.mjs does) so tests always cover every public route.
const cacheDir = resolve('node_modules/.cache');
// One file per worker process: workers start in parallel and must not read a half-written file.
const out = resolve(cacheDir, `haviss-e2e-routes-${process.pid}.cjs`);
mkdirSync(cacheDir, { recursive: true });
buildSync({ entryPoints: [resolve('src/lib/seo.ts')], outfile: out, bundle: true, platform: 'node', format: 'cjs', packages: 'external', define: { 'import.meta.env': '{}' }, logLevel: 'silent' });
const require = createRequire(import.meta.url);
export const publicRoutes: string[] = require(out).publicRoutes;

/** A few representative pages for heavier checks (performance, interactions). */
export const keyRoutes = ['/', '/services', '/services/cmm-retrofit', '/cmm-brands/zeiss', '/products/modular-fixtures', '/training', '/contact', '/request-quote'];

/** Load lazy images and fonts, and let the page settle. */
export async function settle(page: Page) {
  await page.locator('h1').first().waitFor();
  await page.evaluate(async () => {
    document.querySelectorAll<HTMLImageElement>('img[loading="lazy"]').forEach(img => { img.loading = 'eager'; });
    const wait = (ms: number) => new Promise(r => setTimeout(r, ms));
    await Promise.race([Promise.all(Array.from(document.images).map(img => img.decode().catch(() => undefined))), wait(4000)]);
    await Promise.race([document.fonts.ready, wait(2000)]);
  });
}

/** Scroll through the whole page, like a visitor would. */
export async function scrollThrough(page: Page, step = 500) {
  await page.evaluate(async step => {
    for (let y = 0; y < document.documentElement.scrollHeight; y += step) {
      window.scrollTo(0, y);
      await new Promise(r => setTimeout(r, 40));
    }
  }, step);
}

/** Collect browser errors while a test runs. */
export function watchErrors(page: Page) {
  const errors: string[] = [];
  page.on('pageerror', e => errors.push(`pageerror: ${e.message}`));
  page.on('console', m => { if (m.type() === 'error') errors.push(`console: ${m.text()}`); });
  page.on('response', r => { const u = new URL(r.url()); if (u.origin === new URL(page.url() || r.url()).origin && r.status() >= 400) errors.push(`HTTP ${r.status()}: ${u.pathname}`); });
  page.on('requestfailed', r => { if (!r.url().startsWith('data:')) errors.push(`failed request: ${r.url()} (${r.failure()?.errorText})`); });
  return errors;
}
