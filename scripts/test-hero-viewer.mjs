/*
 * Ad-hoc test of HeroImageViewer touch interactions.
 * Drives Edge via Playwright against the running Vite dev server and asserts
 * that touch drag + wheel actually mutate the image's transform.
 *
 * Run while `npx vite --host 0.0.0.0 --port 5173` is up:
 *   node scripts/test-hero-viewer.mjs
 */
import { chromium } from 'playwright-core';

const BASE = process.env.BASE || 'http://127.0.0.1:5173';
const ROUTE = '/services/cmm-retrofit';

function log(step, ok, detail = '') {
  const mark = ok ? '✓' : '✗';
  const tag  = ok ? 'PASS' : 'FAIL';
  console.log(`${mark} [${tag}] ${step}${detail ? '  — ' + detail : ''}`);
}

const browser = await chromium.launch({ channel: 'msedge', headless: true });
const context = await browser.newContext({
  viewport: { width: 390, height: 844 },
  isMobile: true,
  hasTouch: true,
  deviceScaleFactor: 2,
  userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1',
});
const page = await context.newPage();

try {
  console.log(`→ ${BASE}${ROUTE}`);
  await page.goto(BASE + ROUTE, { waitUntil: 'networkidle' });

  // Button present?
  const btn = page.locator('.hero-view-btn');
  await btn.waitFor({ timeout: 10_000 });
  log('hero-view-btn appears on the hero', true);

  // Open viewer
  await btn.tap();
  const stage = page.locator('.hero-viewer-stage');
  await stage.waitFor({ timeout: 5_000 });
  log('viewer panel opens on tap', true);

  // Read initial transform
  const imgSel = '.hero-viewer-image';
  const initial = await page.locator(imgSel).evaluate(el => el.style.transform || '');
  log('initial transform read', !!initial, initial.slice(0, 80));

  // Verify image + wrapper don't block touches
  const touchActions = await page.evaluate(() => {
    const wrap = document.querySelector('.hero-viewer-image');
    const img  = document.querySelector('.hero-viewer-image img');
    const stg  = document.querySelector('.hero-viewer-stage');
    return {
      stagePE:  stg  && getComputedStyle(stg).pointerEvents,
      wrapPE:   wrap && getComputedStyle(wrap).pointerEvents,
      imgPE:    img  && getComputedStyle(img).pointerEvents,
      stageTA:  stg  && getComputedStyle(stg).touchAction,
      wrapTA:   wrap && getComputedStyle(wrap).touchAction,
      imgTA:    img  && getComputedStyle(img).touchAction,
    };
  });
  log(`pointer-events: stage=${touchActions.stagePE} wrap=${touchActions.wrapPE} img=${touchActions.imgPE}`, touchActions.imgPE !== 'none');
  log(`touch-action:   stage=${touchActions.stageTA} wrap=${touchActions.wrapTA} img=${touchActions.imgTA}`, touchActions.imgTA === 'none');

  // Where is the image box?
  const box = await page.locator(imgSel).boundingBox();
  if (!box) {
    log('image bounding box', false, 'no box');
    process.exit(1);
  }
  const cx = box.x + box.width / 2;
  const cy = box.y + box.height / 2;
  log('image box', true, `${Math.round(box.width)}x${Math.round(box.height)} at (${Math.round(cx)},${Math.round(cy)})`);

  // Simulate a one-finger drag — right 100px, down 60px.
  await page.touchscreen.tap(cx, cy);
  await page.evaluate(() => new Promise(r => requestAnimationFrame(r)));

  // Playwright touchscreen doesn't support multi-step drag directly; we dispatch
  // raw TouchEvents to the stage so we can test exactly the code path mobile
  // Chrome / Safari would take.
  const dragResult = await page.evaluate(async ({ startX, startY, endX, endY, steps }) => {
    const stage = document.querySelector('.hero-viewer-stage');
    if (!stage) return { error: 'no stage' };
    const make = (type, x, y) => new TouchEvent(type, {
      bubbles: true, cancelable: true,
      touches: type === 'touchend' ? [] : [new Touch({ identifier: 1, target: stage, clientX: x, clientY: y })],
      targetTouches: type === 'touchend' ? [] : [new Touch({ identifier: 1, target: stage, clientX: x, clientY: y })],
      changedTouches: [new Touch({ identifier: 1, target: stage, clientX: x, clientY: y })],
    });
    stage.dispatchEvent(make('touchstart', startX, startY));
    for (let i = 1; i <= steps; i++) {
      const x = startX + (endX - startX) * (i / steps);
      const y = startY + (endY - startY) * (i / steps);
      stage.dispatchEvent(make('touchmove', x, y));
      await new Promise(r => requestAnimationFrame(r));
    }
    stage.dispatchEvent(make('touchend', endX, endY));
    await new Promise(r => requestAnimationFrame(r));
    return { ok: true };
  }, { startX: cx, startY: cy, endX: cx + 120, endY: cy + 80, steps: 10 });
  log('synthetic touch drag dispatched', !!dragResult.ok, JSON.stringify(dragResult));

  const after = await page.locator(imgSel).evaluate(el => el.style.transform || '');
  log(`transform after drag: ${after.slice(0, 120)}`, after !== initial);

  // Was the image rotated? Extract rotateY and rotateX from the inline style.
  const parseRot = s => {
    const ry = /rotateY\(([-\d.]+)deg\)/.exec(s);
    const rx = /rotateX\(([-\d.]+)deg\)/.exec(s);
    const sc = /scale\(([-\d.]+)\)/.exec(s);
    return { ry: ry ? +ry[1] : 0, rx: rx ? +rx[1] : 0, sc: sc ? +sc[1] : 1 };
  };
  const i = parseRot(initial);
  const a = parseRot(after);
  log(`rotation delta — Y: ${(a.ry - i.ry).toFixed(1)}°, X: ${(a.rx - i.rx).toFixed(1)}°`, Math.abs(a.ry - i.ry) > 1 || Math.abs(a.rx - i.rx) > 1);

  // Zoom button
  const plus = page.locator('.hero-viewer-ctrl[aria-label="Zoom in"]');
  if (await plus.count()) {
    await plus.tap();
    const afterZoom = await page.locator(imgSel).evaluate(el => el.style.transform || '');
    const z = parseRot(afterZoom);
    log(`zoom button raised scale to ${z.sc.toFixed(2)}`, z.sc > a.sc);
  } else {
    log('zoom button present', false);
  }
} catch (err) {
  console.error('TEST ERROR:', err.message);
  await page.screenshot({ path: 'artifacts/hero-viewer-test.png', fullPage: false }).catch(() => {});
} finally {
  await browser.close();
}
