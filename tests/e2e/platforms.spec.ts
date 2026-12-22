import { expect, test, type Page } from '@playwright/test';

async function start(page: Page) {
  await page.goto('/');
  await page.getByRole('button', { name: /START GAME/ }).click();
  await page.waitForFunction(() => (window as any).__DECODIFY__?.scene.isActive('LevelSelect'));
  await page.keyboard.press('Enter');
  await page.waitForFunction(() => (window as any).__DECODIFY__?.scene.isActive('Game'));
}

test('all level fixed platforms have enabled collision bodies', async ({ page }) => {
  await start(page);
  for (let n = 1; n <= 10; n++) {
    const id = '1-' + n;
    await page.evaluate(id => {
      const m = (window as any).__DECODIFY__.scene;
      for (const k of ['Game', 'Hud']) if (m.isActive(k)) m.stop(k);
      m.start('Game', { levelId: id });
    }, id);
    await page.waitForFunction(id => {
      const s = (window as any).__DECODIFY__.scene.getScene('Game');
      return s.levelDef?.id === id && s.player;
    }, id);
    const platformState = await page.evaluate(() => {
      const s = (window as any).__DECODIFY__.scene.getScene('Game');
      return { fixed: s.groups.fixedPlatforms.getChildren().map((o: any) => ({body: !!o.body, enabled:o.body?.enable, visible:o.visible})), moving:s.groups.platforms.getChildren().length };
    });
    expect(platformState.fixed.every((o: any) => o.body && o.enabled && o.visible)).toBe(true);
  }
});

test('double jump crosses the first stepping span and a fall restarts the level', async ({ page }) => {
  await start(page);
  await page.evaluate(() => {
    const s = (window as any).__DECODIFY__.scene.getScene('Game');
    s.player.invulnUntil = Infinity;
    for (const key of ['enemies', 'hazards', 'springs']) {
      for (const obj of s.groups[key].getChildren()) if (obj.body) obj.body.enable = false;
    }
    s.player.body.reset(35 * 32 + 16, 15 * 32 - 14);
  });
  await page.waitForFunction(() => (window as any).__DECODIFY__.scene.getScene('Game').player.body.blocked.down);
  await page.keyboard.down('ArrowRight');
  await page.waitForTimeout(90);
  await page.keyboard.down('Space');
  await page.waitForTimeout(140);
  await page.keyboard.up('Space');
  await page.keyboard.down('Space');
  await page.waitForFunction(() => !(window as any).__DECODIFY__.scene.getScene('Game').player.airJumpAvailable);
  await page.keyboard.up('Space');
  await page.waitForFunction(() => (window as any).__DECODIFY__.scene.getScene('Game').player.x > 41 * 32 + 8);
  await page.keyboard.up('ArrowRight');
  await page.waitForFunction(() => (window as any).__DECODIFY__.scene.getScene('Game').player.body.blocked.down);
  await page.evaluate(() => {
    const s = (window as any).__DECODIFY__.scene.getScene('Game');
    (window as any).oldPlayer = s.player;
    s.player.body.reset(16 * 32 + 16, 15 * 32 + 4);
  });
  await page.waitForFunction(() => {
    const m = (window as any).__DECODIFY__.scene;
    return m.isActive('Game') && m.getScene('Game').player !== (window as any).oldPlayer;
  }, null, { timeout: 10000 });
  expect(await page.evaluate(() => (window as any).__DECODIFY__.scene.getScene('Game').levelDef.id)).toBe('1-1');
});

test('moving spans remain landable while travelling', async ({ page }) => {
  await start(page);
  for (const id of ['1-2', '1-4']) {
    await page.evaluate(id => {
      const m = (window as any).__DECODIFY__.scene;
      for (const k of ['Game', 'Hud']) if (m.isActive(k)) m.stop(k);
      m.start('Game', { levelId: id });
    }, id);
    await page.waitForFunction(id => {
      const m = (window as any).__DECODIFY__.scene;
      return m.isActive('Game') && m.getScene('Game').levelDef.id === id;
    }, id);
    const failures = await page.evaluate(async () => {
      const s = (window as any).__DECODIFY__.scene.getScene('Game');
      const p = s.player;
      p.invulnUntil = Infinity;
      if (s.level.goal?.body) s.level.goal.body.enable = false;
      for (const key of ['enemies', 'hazards', 'springs']) {
        for (const obj of s.groups[key].getChildren()) if (obj.body) obj.body.enable = false;
      }
      const failed: number[] = [];
      const platforms = s.groups.platforms.getChildren();
      for (const platform of platforms) {
        p.body.reset(platform.x, platform.body.top - 24);
        p.body.setVelocity(0, 100);
        let landed = false;
        for (let i = 0; i < 60; i++) {
          await new Promise(resolve => requestAnimationFrame(resolve));
          if (p.body.blocked.down && Math.abs(p.body.bottom - platform.body.top) < 4) {
            landed = true;
            break;
          }
        }
        if (!landed) failed.push(platform.x);
      }
      return { failed, count: platforms.length };
    });
    expect(failures.count).toBeGreaterThan(0);
    expect(failures.failed).toEqual([]);
  }
});
