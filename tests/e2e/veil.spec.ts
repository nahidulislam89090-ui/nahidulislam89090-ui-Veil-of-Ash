import { expect, test } from '@playwright/test';

test('start opens level selection before initializing the first level', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('heading', { name: 'Veil of Ash' })).toBeVisible();
  await expect(page.getByRole('button')).toHaveCount(1);
  await page.getByRole('button', { name: /START GAME/ }).click();
  await page.waitForFunction(() => (window as any).__DECODIFY__?.scene.isActive('LevelSelect'));
  await page.keyboard.press('Enter');
  await page.waitForFunction(() => (window as any).__DECODIFY__?.scene.isActive('Game'));
});

test('shadow abilities activate and respect cooldowns', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: /START GAME/ }).click();
  await page.waitForFunction(() => (window as any).__DECODIFY__?.scene.isActive('LevelSelect'));
  await page.keyboard.press('Enter');
  await page.waitForFunction(() => (window as any).__DECODIFY__?.scene.isActive('Game'));
  for (const [key, ability] of [['f','pulse'],['q','dash'],['g','echo'],['h','surge']]) {
    await page.keyboard.down(key);
    await page.waitForTimeout(100);
    await page.keyboard.up(key);
    const remaining = await page.evaluate(a => {
      const s = (window as any).__DECODIFY__.scene.getScene('Game');
      return s.abilities.remaining(a, s.time.now);
    }, ability);
    expect(remaining).toBeGreaterThan(0);
  }
});

test('final encounter gates exit and awards victory after five stomps', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', e => errors.push(e.message));
  await page.goto('/');
  await page.waitForFunction(() => (window as any).__DECODIFY__?.scene.isActive('Title'));
  await page.evaluate(() => {
    const game = (window as any).__DECODIFY__;
    game.scene.getScene('Title').scene.start('Game', { levelId: '1-10' });
  });
  await page.waitForFunction(() => (window as any).__DECODIFY__.scene.isActive('Game'));
  await page.evaluate(() => {
    const s = (window as any).__DECODIFY__.scene.getScene('Game');
    s.player.body.reset(s.level.goal.x, s.level.goal.y-30);
  });
  await page.waitForTimeout(300);
  expect(await page.evaluate(() => (window as any).__DECODIFY__.scene.isActive('Game'))).toBe(true);
  await page.waitForTimeout(1900);
  for (let i=0; i<5; i++) {
    await page.evaluate(() => {
      const s = (window as any).__DECODIFY__.scene.getScene('Game');
      const b = s.master.sprite.getBounds();
      s.player.body.reset(b.centerX, b.top-18);
      s.player.body.setVelocityY(260);
    });
    await page.waitForTimeout(850);
  }
  expect(await page.evaluate(() => (window as any).__DECODIFY__.scene.getScene('Game').master.hp)).toBe(0);
  await page.evaluate(() => {
    const s = (window as any).__DECODIFY__.scene.getScene('Game');
    s.player.body.reset(s.level.goal.x, s.level.goal.y-30);
  });
  await page.waitForFunction(() => (window as any).__DECODIFY__.scene.isActive('Result'));
  expect(errors).toEqual([]);
});

test('pulse, echo and surge damage patrols', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: /START GAME/ }).click();
  await page.waitForFunction(() => (window as any).__DECODIFY__?.scene.isActive('LevelSelect'));
  await page.keyboard.press('Enter');
  await page.waitForFunction(() => (window as any).__DECODIFY__?.scene.isActive('Game'));
  await page.evaluate(() => {
    const s = (window as any).__DECODIFY__.scene.getScene('Game');
    (window as any).testEnemy = s.groups.enemies.getChildren().find((e: any) => e.interactive);
    s.player.body.reset((window as any).testEnemy.x-28, (window as any).testEnemy.y);
  });
  const press = async (key: string, ms = 120) => {
    await page.keyboard.down(key);
    await page.waitForTimeout(ms);
    await page.keyboard.up(key);
  };
  await press('f');
  expect(await page.evaluate(() => (window as any).testEnemy.hp)).toBe(1);
  await page.evaluate(() => {
    const s = (window as any).__DECODIFY__.scene.getScene('Game');
    s.player.body.reset((window as any).testEnemy.x-80, (window as any).testEnemy.y);
  });
  await press('g', 300);
  expect(await page.evaluate(() => (window as any).testEnemy.hp)).toBe(0);
  await page.evaluate(() => {
    const s = (window as any).__DECODIFY__.scene.getScene('Game');
    (window as any).testEnemy = s.groups.enemies.getChildren().find((e: any) => e.alive && e.interactive);
    s.player.body.reset((window as any).testEnemy.x-45, (window as any).testEnemy.y);
  });
  await press('h');
  expect(await page.evaluate(() => (window as any).testEnemy.hp)).toBe(0);
  await press('q');
  await page.keyboard.press('Escape');
  await page.waitForFunction(() => (window as any).__DECODIFY__.scene.isActive('Pause'));
  await page.keyboard.press('r');
  await page.waitForFunction(() => (window as any).__DECODIFY__.scene.isActive('Game'));
});

test('NPCs load once, remain visible after SHIFT, and E talks to the nearest', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: /START GAME/ }).click();
  await page.waitForFunction(() => (window as any).__DECODIFY__?.scene.isActive('LevelSelect'));
  for (const id of ['1-2', '1-3', '1-4']) {
    await page.evaluate(levelId => {
      const m = (window as any).__DECODIFY__.scene;
      for (const key of ['Game','Hud','LevelSelect']) if (m.isActive(key)) m.stop(key);
      m.start('Game', { levelId });
    }, id);
    await page.waitForFunction(levelId => {
      const m = (window as any).__DECODIFY__.scene;
      return m.isActive('Game') && m.getScene('Game').levelDef.id === levelId;
    }, id);
    const initial = await page.evaluate(() => {
      const s = (window as any).__DECODIFY__.scene.getScene('Game');
      const npc = s.groups.npcs.getChildren()[0];
      return { visible: npc.visible, active: npc.active, animation: npc.anims.currentAnim?.key, line: npc.lineIndex };
    });
    expect(initial).toEqual({ visible: true, active: true, animation: 'npc-idle', line: 0 });
    const startX = await page.evaluate(() => (window as any).__DECODIFY__.scene.getScene('Game').groups.npcs.getChildren()[0].x);
    await page.waitForTimeout(350);
    expect(await page.evaluate(() => (window as any).__DECODIFY__.scene.getScene('Game').groups.npcs.getChildren()[0].x)).not.toBe(startX);
    await page.keyboard.press('e');
    await page.waitForTimeout(100);
    expect(await page.evaluate(() => {
      const s = (window as any).__DECODIFY__.scene.getScene('Game');
      return [s.levelDef.id, s.groups.npcs.getChildren()[0].lineIndex];
    })).toEqual([id, 0]);
    await page.evaluate(() => {
      const s = (window as any).__DECODIFY__.scene.getScene('Game');
      const npc = s.groups.npcs.getChildren()[0];
      s.player.body.reset(npc.x+30, npc.y);
    });
    await page.waitForTimeout(100);
    expect(await page.evaluate(() => (window as any).__DECODIFY__.scene.getScene('Game').npcPrompt.visible)).toBe(true);
    await page.keyboard.down('e');
    await page.waitForTimeout(100);
    await page.keyboard.down('e');
    await page.waitForTimeout(100);
    await page.keyboard.up('e');
    expect(await page.evaluate(() => {
      const s = (window as any).__DECODIFY__.scene.getScene('Game');
      return [s.levelDef.id, s.groups.npcs.getChildren()[0].lineIndex];
    })).toEqual([id, 1]);
    await page.keyboard.press('Shift');
    await page.waitForTimeout(100);
    expect(await page.evaluate(() => {
      const s = (window as any).__DECODIFY__.scene.getScene('Game');
      return [s.groups.npcs.getChildren().length, s.groups.npcs.getChildren()[0].visible];
    })).toEqual([1, true]);
  }
});

test('start highlights the latest unlocked stage without entering it automatically', async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem('decodify.save.v1', JSON.stringify({
      version: 1, unlocked: ['1-1','1-2'], best: { '1-1': { coins: 2, score: 20 } },
    }));
  });
  await page.goto('/');
  await page.getByRole('button', { name: /START GAME/ }).click();
  await page.waitForFunction(() => (window as any).__DECODIFY__?.scene.isActive('LevelSelect'));
  expect(await page.evaluate(() => {
    const m = (window as any).__DECODIFY__.scene;
    return [m.isActive('Game'), m.getScene('LevelSelect').selected];
  })).toEqual([false, 1]);
  await page.keyboard.press('Enter');
  await page.waitForFunction(() => (window as any).__DECODIFY__.scene.isActive('Game'));
  expect(await page.evaluate(() => (window as any).__DECODIFY__.scene.getScene('Game').levelDef.id)).toBe('1-2');
});

test('interaction chooses the closest NPC and does not queue while paused', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: /START GAME/ }).click();
  await page.waitForFunction(() => (window as any).__DECODIFY__?.scene.isActive('LevelSelect'));
  await page.evaluate(() => (window as any).__DECODIFY__.scene.start('Game', { levelId: '1-2' }));
  await page.waitForFunction(() => (window as any).__DECODIFY__.scene.isActive('Game'));
  await page.evaluate(() => {
    const s = (window as any).__DECODIFY__.scene.getScene('Game');
    const first = s.groups.npcs.getChildren()[0];
    const second = new first.constructor(s, 440, 464, { name: 'Second', lines: ['Second line'] });
    first.patrol?.pause(); second.patrol?.pause();
    first.body.reset(400,464); second.body.reset(440,464);
    s.player.body.reset(410,464);
    (window as any).testNpcs = [first,second];
  });
  await page.keyboard.press('Escape');
  await page.waitForFunction(() => (window as any).__DECODIFY__.scene.isActive('Pause'));
  await page.keyboard.press('e');
  await page.keyboard.press('Escape');
  await page.waitForFunction(() => (window as any).__DECODIFY__.scene.isActive('Game'));
  await page.waitForTimeout(100);
  expect(await page.evaluate(() => (window as any).testNpcs.map((n: any) => n.lineIndex))).toEqual([0,0]);
  await page.keyboard.press('e');
  await page.waitForTimeout(100);
  expect(await page.evaluate(() => (window as any).testNpcs.map((n: any) => n.lineIndex))).toEqual([1,0]);
});
