import { test, expect } from '@playwright/test';
import { scrollThrough } from './helpers';

const isMobile = (name: string) => name === 'mobile';

test('services menu opens, lists every service and closes with Escape', async ({ page }, testInfo) => {
  test.skip(isMobile(testInfo.project.name), 'desktop navigation');
  await page.goto('/');
  const toggle = page.getByRole('button', { name: 'Show services' });
  await toggle.click();
  await expect(toggle).toHaveAttribute('aria-expanded', 'true');
  await expect(page.locator('.nav-dropdown a')).toHaveCount(8);
  await page.keyboard.press('Escape');
  await expect(page.locator('.nav-dropdown')).toHaveCount(0);
});

test('mobile menu opens, navigates and closes', async ({ page }, testInfo) => {
  test.skip(!isMobile(testInfo.project.name), 'mobile navigation');
  await page.goto('/');
  const menu = page.getByRole('button', { name: 'Menu' });
  await menu.click();
  await expect(page.locator('#main-navigation')).toBeVisible();
  await page.locator('#main-navigation').getByRole('link', { name: 'Training' }).click();
  await expect(page).toHaveURL(/\/training$/);
  await expect(page.getByRole('button', { name: 'Menu' })).toHaveAttribute('aria-expanded', 'false');
});

test('skip link appears on keyboard focus and moves focus to the content', async ({ page }) => {
  await page.goto('/');
  await page.keyboard.press('Tab');
  const skip = page.locator('.skip-link');
  await expect(skip).toBeFocused();
  await expect(skip).toBeInViewport();
  await page.keyboard.press('Enter');
  await expect(page.locator('#main')).toBeFocused();
});

test('keyboard focus is always visible', async ({ page }, testInfo) => {
  test.skip(isMobile(testInfo.project.name), 'keyboard test');
  await page.goto('/');
  const invisible: string[] = [];
  for (let i = 0; i < 25; i++) {
    await page.keyboard.press('Tab');
    const state = await page.evaluate(() => {
      const el = document.activeElement as HTMLElement | null;
      if (!el || el === document.body) return null;
      const s = getComputedStyle(el);
      const visible = (s.outlineStyle !== 'none' && parseFloat(s.outlineWidth) > 0) || s.boxShadow !== 'none';
      return { visible, label: `${el.tagName.toLowerCase()} "${(el.textContent || el.getAttribute('aria-label') || '').trim().slice(0, 30)}"` };
    });
    if (state && !state.visible) invisible.push(state.label);
  }
  expect(invisible, 'elements with no visible focus indicator').toEqual([]);
});

test('service FAQ answers open and close', async ({ page }) => {
  await page.goto('/services/cmm-calibration');
  const faq = page.locator('.faq-list details').first();
  await faq.locator('summary').click();
  await expect(faq).toHaveAttribute('open', '');
  await faq.locator('summary').click();
  await expect(faq).not.toHaveAttribute('open', '');
});

test('scroll animations reveal everything and the back-to-top button works', async ({ page }) => {
  await page.goto('/');
  await scrollThrough(page);
  await page.waitForTimeout(1500);
  const stuck = await page.evaluate(() => Array.from(document.querySelectorAll<HTMLElement>('[data-reveal="pending"]')).filter(el => { const r = el.getBoundingClientRect(); return r.bottom > 0 && r.top < innerHeight; }).length);
  expect(stuck, 'elements on screen still hidden by the reveal animation').toBe(0);
  const top = page.getByRole('button', { name: 'Back to top' });
  await expect(top).toBeVisible();
  await top.click();
  await expect.poll(() => page.evaluate(() => scrollY)).toBeLessThan(5);
});

test('footer stays visible after moving between pages (regression)', async ({ page }) => {
  await page.goto('/services');
  await page.locator('a[href="/"]').filter({ hasText: 'Home' }).first().evaluate(a => (a as HTMLAnchorElement).click());
  await expect(page).toHaveURL(/\/$/);
  // The 3D page transition swaps pages after the old one has swung away: wait for it to finish.
  await expect(page.locator('.hero h1')).toBeVisible();
  await expect(page.locator('html')).not.toHaveClass(/is-page-transitioning/);
  await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
  await page.waitForTimeout(1500);
  await expect(page.locator('.footer-main > div').first()).toHaveCSS('opacity', '1');
  await expect(page.locator('.footer-brands')).toHaveCSS('opacity', '1');
});

test('quote form blocks an empty submission and never claims success', async ({ page }) => {
  await page.goto('/request-quote');
  const form = page.locator('form').first();
  await expect(form).toBeVisible();
  const submit = form.locator('button[type="submit"], button:not([type])').last();
  if (await submit.isEnabled()) await submit.click();
  const invalid = await form.evaluate(f => Array.from((f as HTMLFormElement).elements).filter(el => (el as HTMLInputElement).willValidate && !(el as HTMLInputElement).checkValidity()).length);
  expect(invalid, 'required fields flagged as invalid').toBeGreaterThan(0);
  await expect(page.locator('.form-status.success')).toHaveCount(0);
  // Every visible field needs an accessible label.
  const unlabeled = await form.evaluate(f => Array.from(f.querySelectorAll<HTMLInputElement>('input:not([type=hidden]), select, textarea')).filter(el => el.offsetParent !== null && !el.labels?.length && !el.getAttribute('aria-label') && !el.getAttribute('aria-labelledby')).map(el => el.name || el.id || el.type));
  expect(unlabeled, 'form fields without a label').toEqual([]);
});

test('phone call links use international format', async ({ page }) => {
  await page.goto('/contact');
  const tels = await page.$$eval('a[href^="tel:"]', as => as.map(a => a.getAttribute('href')));
  expect(tels.length).toBeGreaterThan(0);
  for (const t of tels) expect(t).toMatch(/^tel:\+91\d{10}$/);
});
