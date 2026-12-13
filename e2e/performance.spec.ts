import { test, expect } from '@playwright/test';
import { keyRoutes } from './helpers';

/*
 * Performance budgets for key pages. On the mobile project the CPU is slowed 4× and the
 * network shaped like a fast 4G connection, to approximate a mid-range phone.
 * Numbers are measured locally, so treat them as relative indicators, not field data.
 */
const budget = { lcpMs: 2500, cls: 0.1, pageKB: 1800, jsKB: 450, imageKB: 1200 };

for (const route of keyRoutes) {
  test(`perf ${route}`, async ({ page }, testInfo) => {
    const mobile = testInfo.project.name.includes('mobile');
    if (mobile) {
      const cdp = await page.context().newCDPSession(page);
      await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 });
      await cdp.send('Network.enable');
      await cdp.send('Network.emulateNetworkConditions', { offline: false, latency: 70, downloadThroughput: 9 * 1024 * 1024 / 8, uploadThroughput: 3 * 1024 * 1024 / 8 });
    }
    await page.addInitScript(() => {
      (window as any).__perf = { lcp: 0, cls: 0 };
      new PerformanceObserver(list => { for (const e of list.getEntries()) (window as any).__perf.lcp = e.startTime; }).observe({ type: 'largest-contentful-paint', buffered: true });
      new PerformanceObserver(list => { for (const e of list.getEntries() as any[]) if (!e.hadRecentInput) (window as any).__perf.cls += e.value; }).observe({ type: 'layout-shift', buffered: true });
    });
    await page.goto(route, { waitUntil: 'load' });
    await page.waitForTimeout(1500);
    // Scroll to the bottom so lazy images count towards page weight.
    await page.evaluate(async () => { for (let y = 0; y < document.documentElement.scrollHeight; y += 600) { window.scrollTo(0, y); await new Promise(r => setTimeout(r, 60)); } });
    await page.waitForLoadState('networkidle');
    const m = await page.evaluate(() => {
      const nav = performance.getEntriesByType('navigation')[0] as PerformanceNavigationTiming;
      const res = performance.getEntriesByType('resource') as PerformanceResourceTiming[];
      const kb = (f: (r: PerformanceResourceTiming) => boolean) => Math.round(res.filter(f).reduce((s, r) => s + (r.transferSize || r.encodedBodySize), 0) / 1024);
      const dpr = window.devicePixelRatio;
      const oversized = Array.from(document.images).filter(i => i.naturalWidth && i.clientWidth && i.naturalWidth > i.clientWidth * dpr * 2.2).map(i => `${new URL(i.currentSrc).pathname} ${i.naturalWidth}px shown at ${i.clientWidth}px`);
      const fcp = performance.getEntriesByName('first-contentful-paint')[0]?.startTime || 0;
      return {
        ttfb: Math.round(nav.responseStart), fcp: Math.round(fcp), lcp: Math.round((window as any).__perf.lcp), cls: Number((window as any).__perf.cls.toFixed(3)),
        pageKB: kb(() => true) + Math.round((nav.transferSize || nav.encodedBodySize) / 1024),
        jsKB: kb(r => r.initiatorType === 'script' || /\.js(\?|$)/.test(r.name)),
        cssKB: kb(r => /\.css(\?|$)/.test(r.name)),
        imageKB: kb(r => r.initiatorType === 'img' || /\.(webp|png|jpe?g|svg|avif)(\?|$)/.test(r.name)),
        fontKB: kb(r => /\.woff2?(\?|$)/.test(r.name)),
        requests: res.length + 1,
        scripts: res.filter(r => /\.js(\?|$)/.test(r.name)).map(r => `${new URL(r.name).pathname.split('/').pop()} ${Math.round((r.transferSize || r.encodedBodySize) / 1024)}KB`),
        oversized,
      };
    });
    await testInfo.attach('metrics.json', { body: JSON.stringify(m, null, 2), contentType: 'application/json' });
    console.log(`[${testInfo.project.name}] ${route} LCP ${m.lcp}ms FCP ${m.fcp}ms CLS ${m.cls} | ${m.pageKB}KB total (JS ${m.jsKB}, CSS ${m.cssKB}, img ${m.imageKB}, font ${m.fontKB}) ${m.requests} req | ${m.scripts.join(', ')}`);
    expect.soft(m.lcp, 'Largest Contentful Paint (ms)').toBeLessThanOrEqual(budget.lcpMs);
    expect.soft(m.cls, 'Cumulative Layout Shift').toBeLessThanOrEqual(budget.cls);
    expect.soft(m.pageKB, 'total page weight (KB)').toBeLessThanOrEqual(budget.pageKB);
    expect.soft(m.jsKB, 'JavaScript transferred (KB)').toBeLessThanOrEqual(budget.jsKB);
    expect.soft(m.imageKB, 'images transferred (KB)').toBeLessThanOrEqual(budget.imageKB);
    // Reported, not failed: serving smaller image variants (srcset) is an optimisation, not a defect.
    if (m.oversized.length) testInfo.annotations.push({ type: 'warning', description: `Images much larger than displayed: ${m.oversized.join('; ')}` });
  });
}
