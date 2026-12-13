import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { publicRoutes, settle } from './helpers';

// Automated WCAG 2.1 A/AA checks with axe-core on every public page.
// Serious and critical issues fail the test; moderate/minor ones are attached to the report.
test.use({ reducedMotion: 'reduce' });

for (const route of publicRoutes) {
  test(`a11y ${route}`, async ({ page }, testInfo) => {
    await page.goto(route);
    await settle(page);
    const results = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']).analyze();
    const summary = results.violations.map(v => ({
      rule: v.id, impact: v.impact, help: v.help, count: v.nodes.length,
      examples: v.nodes.slice(0, 25).map(n => `${n.target.join(' ')} — ${n.failureSummary?.split('\n').slice(1, 2).join(' ').trim()}`),
    }));
    await testInfo.attach('axe-violations.json', { body: JSON.stringify(summary, null, 2), contentType: 'application/json' });
    const blocking = summary.filter(v => v.impact === 'serious' || v.impact === 'critical');
    expect(blocking, `serious/critical accessibility issues on ${route}`).toEqual([]);
  });
}
