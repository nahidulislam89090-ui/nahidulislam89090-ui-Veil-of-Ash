import { expect, test } from '@playwright/test';

const LANDSCAPE_VIEWPORTS = [
  { name: '844x390', width: 844, height: 390, hasTouch: true },
  { name: '932x430', width: 932, height: 430, hasTouch: true },
  { name: '800x360', width: 800, height: 360, hasTouch: true },
  { name: '1280x720', width: 1280, height: 720, hasTouch: false },
];

for (const vp of LANDSCAPE_VIEWPORTS) {
  test(`landscape layout ${vp.name} centers canvas cleanly`, async ({ browser }) => {
    const context = await browser.newContext({
      viewport: { width: vp.width, height: vp.height },
      hasTouch: vp.hasTouch,
      isMobile: vp.hasTouch,
    });
    const page = await context.newPage();

    try {
      await page.goto('/', { waitUntil: 'domcontentloaded' });
      await page.waitForSelector('canvas', { timeout: 15_000 });
      await page.waitForSelector('.veil-start', { timeout: 10_000 });

      await page.evaluate(() => {
        const game = window.__DECODIFY__;
        game?.scene.start('Game', { levelId: '1-1' });
      });
      await page.waitForTimeout(350);

      const metrics = await page.evaluate(() => {
        const canvas = document.querySelector('#game canvas');
        const rect = canvas?.getBoundingClientRect();
        const vw = window.innerWidth;
        const vh = window.innerHeight;
        const rotateOverlay = document.querySelector('#rotate-overlay');
        const touchLayer = document.querySelector('.veil-touch-layer');
        const buttons = [...document.querySelectorAll('.veil-touch-btn')].map((el) => {
          const r = el.getBoundingClientRect();
          return {
            label: el.getAttribute('aria-label') ?? '',
            left: r.left,
            top: r.top,
            right: r.right,
            bottom: r.bottom,
            width: r.width,
            height: r.height,
          };
        });
        return {
          vw,
          vh,
          canvas: rect
            ? {
                left: rect.left,
                top: rect.top,
                rightGap: vw - rect.right,
                bottomGap: vh - rect.bottom,
                width: rect.width,
                height: rect.height,
                ratio: rect.width / rect.height,
              }
            : null,
          rotateDisplay: rotateOverlay ? getComputedStyle(rotateOverlay).display : 'none',
          touchLayerPresent: Boolean(touchLayer),
          buttons,
        };
      });

      expect(metrics.canvas).not.toBeNull();
      const canvas = metrics.canvas!;

      // Canvas must be centered within 2px horizontally and vertically (no double-shift!).
      expect(Math.abs(canvas.left - canvas.rightGap)).toBeLessThanOrEqual(2);
      expect(Math.abs(canvas.top - canvas.bottomGap)).toBeLessThanOrEqual(2);

      // Preserve 16:9 pixel-art aspect ratio (960 / 540 = 1.778).
      expect(Math.abs(canvas.ratio - 960 / 540)).toBeLessThan(0.02);

      // Maximize height in landscape viewports (within 2px).
      expect(canvas.height).toBeGreaterThanOrEqual(vp.height - 2);

      // Rotate overlay must stay hidden in landscape.
      expect(metrics.rotateDisplay).toBe('none');

      if (vp.hasTouch) {
        expect(metrics.touchLayerPresent).toBe(true);
        // 2 move + 1 jump + 6 abilities = 9 buttons
        expect(metrics.buttons.length).toBe(9);
        for (const btn of metrics.buttons) {
          expect(btn.left).toBeGreaterThanOrEqual(0);
          expect(btn.top).toBeGreaterThanOrEqual(0);
          expect(btn.right).toBeLessThanOrEqual(vp.width);
          expect(btn.bottom).toBeLessThanOrEqual(vp.height);
          expect(btn.width).toBeGreaterThanOrEqual(42);
          expect(btn.height).toBeGreaterThanOrEqual(42);
        }
      } else {
        expect(metrics.touchLayerPresent).toBe(false);
      }
    } finally {
      await context.close();
    }
  });
}
