import { test, expect } from '@playwright/test';
import { publicRoutes } from './helpers';

// Crawl every public page and check that internal links and #anchors lead somewhere real.
test('internal links and anchors resolve', async ({ page, request }, testInfo) => {
  test.skip(testInfo.project.name !== 'desktop', 'link graph is the same on every device');
  test.setTimeout(180_000);
  const known = new Set(publicRoutes);
  const dynamic = [/^\/admin$/, /^\/products\/equipment\/[^/]+$/];
  const ids = new Map<string, Set<string>>();
  const links: { from: string; href: string }[] = [];
  for (const route of publicRoutes) {
    await page.goto(route);
    await page.locator('h1').first().waitFor();
    const found = await page.evaluate(() => ({
      ids: Array.from(document.querySelectorAll('[id]')).map(e => e.id),
      hrefs: Array.from(document.querySelectorAll('a[href]')).map(a => a.getAttribute('href') || ''),
    }));
    ids.set(route, new Set(found.ids));
    found.hrefs.forEach(href => links.push({ from: route, href }));
  }
  const problems: string[] = [];
  for (const { from, href } of links) {
    if (/^(mailto:|tel:|https?:)/.test(href)) {
      if (href.startsWith('tel:') && !/^tel:\+\d{8,15}$/.test(href)) problems.push(`${from}: malformed phone link ${href}`);
      continue;
    }
    const url = new URL(href, 'http://local' + from);
    const path = url.pathname.replace(/\/$/, '') || '/';
    if (!known.has(path) && !dynamic.some(rx => rx.test(path)) && !/\.(webp|png|jpe?g|svg|pdf|xml|txt)$/.test(path)) problems.push(`${from}: link to unknown page ${href}`);
    if (/\.(webp|png|jpe?g|svg|pdf)$/.test(path)) {
      const res = await request.get(path);
      if (!res.ok()) problems.push(`${from}: file link ${href} returns ${res.status()}`);
    }
    if (url.hash && known.has(path) && !ids.get(path)?.has(decodeURIComponent(url.hash.slice(1)))) problems.push(`${from}: anchor ${href} has no target`);
  }
  expect([...new Set(problems)]).toEqual([]);
});

// Every public page should be reachable from at least one other page.
test('no orphan pages', async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== 'desktop', 'same on every device');
  test.setTimeout(180_000);
  const linkedTo = new Set<string>(['/']);
  for (const route of publicRoutes) {
    await page.goto(route);
    await page.locator('h1').first().waitFor();
    const hrefs = await page.$$eval('a[href^="/"]', as => as.map(a => (a.getAttribute('href') || '').split(/[?#]/)[0].replace(/\/$/, '') || '/'));
    hrefs.filter(h => h !== route).forEach(h => linkedTo.add(h));
  }
  expect(publicRoutes.filter(r => !linkedTo.has(r)), 'pages nothing links to').toEqual([]);
});
