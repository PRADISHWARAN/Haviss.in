// Run against a local Vite server with node scripts/test-hero-viewer.mjs.
import { chromium, expect } from '@playwright/test';

const BASE = process.env.BASE || 'http://127.0.0.1:5173';
const ROUTE = '/services/cmm-retrofit';

async function drag(page, touch, x, y) {
  if (touch) {
    const session = await page.context().newCDPSession(page);
    await session.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y }] });
    for (let dx = 15; dx <= 120; dx += 15) {
      await session.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: x + dx, y }] });
    }
    await session.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    await session.detach();
  } else {
    await page.mouse.move(x, y);
    await page.mouse.down();
    await page.mouse.move(x + 120, y, { steps: 8 });
    await page.mouse.up();
  }
}

async function checkViewer(browser, touch) {
  const mode = touch ? 'touch' : 'mouse';
  const page = await browser.newPage({
    viewport: touch ? { width: 390, height: 844 } : { width: 1366, height: 850 },
    isMobile: touch,
    hasTouch: touch,
    reducedMotion: 'no-preference',
  });
  const press = locator => touch ? locator.tap() : locator.click();
  await page.addInitScript(() => sessionStorage.setItem('haviss-intro-shown', '1'));
  await page.route('**/*.supabase.co/**', route => route.fulfill({ json: [] }));
  await page.goto(BASE + ROUTE);
  await press(page.locator('.hero-view-btn'));

  const photo = page.locator('.hero-viewer-image img');
  await photo.evaluate(img => img.decode());
  await page.locator('.hero-viewer').evaluate(async viewer => {
    await Promise.all(viewer.getAnimations({ subtree: true })
      .filter(animation => animation.animationName === 'hero-viewer-enter')
      .map(animation => animation.finished));
  });

  // CSS animations can override inline transforms. Measure the actual projected photo.
  const width = () => photo.evaluate(img => img.getBoundingClientRect().width);
  const initial = await photo.boundingBox();
  const reset = async () => {
    await press(page.getByRole('button', { name: 'Reset view' }));
    await expect.poll(width, mode + ' reset should restore the original width').toBeCloseTo(initial.width, 0);
  };

  await drag(page, touch, initial.x + initial.width / 2, initial.y + initial.height / 2);
  await expect.poll(width, mode + ' horizontal drag should visibly tilt the photo').toBeLessThan(initial.width * 0.85);
  await reset();
  await press(page.getByRole('button', { name: 'Zoom in' }));
  await expect.poll(width, mode + ' zoom should enlarge the photo').toBeGreaterThan(initial.width * 1.15);
  await reset();
  await page.close();
  console.log('PASS', mode, 'drag, zoom and reset');
}

const browser = await chromium.launch({ channel: 'msedge', headless: true });
try {
  await checkViewer(browser, false);
  await checkViewer(browser, true);
} finally {
  await browser.close();
}
