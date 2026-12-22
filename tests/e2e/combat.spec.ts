import { expect, test, type Page } from '@playwright/test';

async function startFirstLevel(page: Page): Promise<void> {
  await page.goto('/');
  await page.getByRole('button', { name: /START GAME/ }).click();
  await page.waitForFunction(() => (window as any).__DECODIFY__?.scene.isActive('LevelSelect'));
  await page.keyboard.press('Enter');
  await page.waitForFunction(() => (window as any).__DECODIFY__?.scene.isActive('Game'));
  await page.waitForFunction(() => (window as any).__DECODIFY__.scene.getScene('Game').player.body.blocked.down);
}

async function tap(page: Page, key: string): Promise<void> {
  await page.keyboard.down(key);
  await page.waitForTimeout(60);
  await page.keyboard.up(key);
}

test('J katana damages a frontal enemy and respects its cooldown', async ({ page }) => {
  await startFirstLevel(page);
  await page.evaluate(() => {
    const scene = (window as any).__DECODIFY__.scene.getScene('Game');
    const enemy = scene.groups.enemies.getChildren()[0];
    const player = scene.player;
    player.facing = 1;
    enemy.body.moves = false;
    enemy.body.allowGravity = false;
    enemy.body.reset(player.x + 48, player.y);
    enemy.hp = 2;
    (window as any).combatTarget = enemy;
  });

  await tap(page, 'j');
  const firstStrike = await page.evaluate(() => {
    const scene = (window as any).__DECODIFY__.scene.getScene('Game');
    const enemy = (window as any).combatTarget;
    return {
      cooldown: scene.abilities.remaining('katana', 0),
      hp: enemy.hp,
      alive: enemy.alive,
      player: { x: scene.player.x, y: scene.player.y, direction: scene.player.direction },
      enemy: { x: enemy.x, y: enemy.y, body: { x: enemy.body.x, y: enemy.body.y, width: enemy.body.width, height: enemy.body.height } },
    };
  });
  expect(firstStrike.cooldown, JSON.stringify(firstStrike)).toBeGreaterThan(0);
  await page.waitForFunction(() => (window as any).combatTarget.hp === 1);
  expect(await page.evaluate(() => (window as any).__DECODIFY__.scene.getScene('Game').abilities.remaining('katana', 0))).toBeGreaterThan(0);

  await tap(page, 'j');
  expect(await page.evaluate(() => (window as any).combatTarget.hp)).toBe(1);
  await page.waitForTimeout(430);
  await tap(page, 'j');
  await page.waitForFunction(() => !(window as any).combatTarget.alive);
});

test('K shuriken travels forward, damages on impact, and is cleaned up', async ({ page }) => {
  await startFirstLevel(page);
  await page.evaluate(() => {
    const scene = (window as any).__DECODIFY__.scene.getScene('Game');
    const enemy = scene.groups.enemies.getChildren()[0];
    const player = scene.player;
    player.facing = 1;
    enemy.body.moves = false;
    enemy.body.allowGravity = false;
    enemy.body.reset(player.x + 220, player.y);
    enemy.hp = 2;
    (window as any).combatTarget = enemy;
  });

  await tap(page, 'k');
  await page.waitForFunction(() => (window as any).combatTarget.hp === 1);
  await page.waitForFunction(() => (window as any).__DECODIFY__.scene.getScene('Game').abilities.shurikens.length === 0);
  expect(await page.evaluate(() => (window as any).__DECODIFY__.scene.getScene('Game').abilities.remaining('shuriken', 0))).toBeGreaterThan(0);
});

test('Katana and shuriken can damage the final boss', async ({ page }) => {
  await page.goto('/');
  await page.waitForFunction(() => (window as any).__DECODIFY__?.scene.isActive('Title'));
  await page.evaluate(() => {
    const manager = (window as any).__DECODIFY__.scene;
    manager.getScene('Title').scene.start('Game', { levelId: '1-10' });
  });
  await page.waitForFunction(() => (window as any).__DECODIFY__.scene.isActive('Game'));
  await page.evaluate(() => {
    const scene = (window as any).__DECODIFY__.scene.getScene('Game');
    const boss = scene.master;
    boss.stage = 'ready';
    boss.until = scene.time.now + 500;
    boss.lastHit = -1000;
    scene.player.invulnUntil = Infinity;
    scene.player.body.setAllowGravity(false);
  });
  await page.waitForTimeout(100);
  await page.evaluate(() => {
    const scene = (window as any).__DECODIFY__.scene.getScene('Game');
    scene.player.facing = 1;
    scene.player.body.reset(scene.master.sprite.x - 40, scene.master.ground - 48);
  });

  await tap(page, 'j');
  await page.waitForFunction(() => (window as any).__DECODIFY__.scene.getScene('Game').master.hp === 4);
  await page.waitForTimeout(700);
  await page.evaluate(() => {
    const scene = (window as any).__DECODIFY__.scene.getScene('Game');
    scene.player.body.reset(scene.master.sprite.x - 70, scene.master.ground - 48);
    scene.player.facing = 1;
  });
  await tap(page, 'k');
  await page.waitForFunction(() => (window as any).__DECODIFY__.scene.getScene('Game').master.hp === 3);
});
