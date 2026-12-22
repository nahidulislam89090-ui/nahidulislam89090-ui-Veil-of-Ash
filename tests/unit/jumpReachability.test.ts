import { describe, expect, it } from 'vitest';
import { GAME } from '@/config/game';
import { TUNING } from '@/config/physics';
import { JUMP_PHYSICS, jumpReach, maximumJumpRise } from '@/utils/jumpPhysics';
import { WORLDS } from '@/levels/worlds';
import type { LevelDef } from '@/types';

interface Surface { left: number; right: number; top: number; source: string }

function surfaces(level: LevelDef): Surface[] {
  const tile = level.tileSize ?? GAME.TILE_SIZE;
  const result: Surface[] = [];
  const kindAt = (x: number, y: number) => {
    const char = level.map[y]?.[x];
    return char ? level.legend[char] : undefined;
  };

  for (let y = 0; y < level.map.length; y += 1) {
    for (const kind of ['solid', 'oneway'] as const) {
      let start = -1;
      const close = (end: number) => {
        if (start < 0) return;
        let safeStart = -1;
        for (let x = start; x <= end; x += 1) {
          const safe = x < end && kindAt(x, y) === kind && kindAt(x, y - 1) !== 'spike';
          if (safe && safeStart < 0) safeStart = x;
          if (!safe && safeStart >= 0) {
            result.push({ left: safeStart * tile, right: x * tile, top: y * tile, source: `${kind} row ${y}` });
            safeStart = -1;
          }
        }
        start = -1;
      };
      for (let x = 0; x <= level.map[0].length; x += 1) {
        const matches = x < level.map[0].length && kindAt(x, y) === kind;
        if (matches && start < 0) start = x;
        if (!matches) close(x);
      }
    }
  }

  for (const object of level.objects ?? []) {
    if (object.type === 'platform.fixed') {
      result.push({ left: object.x * tile, right: (object.x + Number(object.w ?? 1)) * tile, top: object.y * tile, source: 'fixed platform' });
    } else if (object.type === 'platform.moving') {
      const dx = Number(object.dx ?? 0) * tile;
      const dy = Number(object.dy ?? 0) * tile;
      result.push({ left: object.x * tile + Math.min(0, dx) - 1.5 * tile, right: object.x * tile + Math.max(0, dx) + 1.5 * tile, top: object.y * tile - Math.max(0, dy), source: 'moving platform envelope' });
    }
  }
  return result;
}

function isTransitionReachable(from: Surface, to: Surface): boolean {
  const horizontalGap = to.left >= from.right
    ? to.left - from.right - JUMP_PHYSICS.bodyWidthPx
    : from.left >= to.right
      ? from.left - to.right - JUMP_PHYSICS.bodyWidthPx
      : 0;
  const risePx = from.top - to.top;
  const envelope = jumpReach(risePx, true);
  return envelope !== null && horizontalGap <= envelope.distancePx + 0.01;
}

function routeToGoal(level: LevelDef): { reachable: boolean; route: Surface[]; count: number } {
  const all = surfaces(level);
  const tile = level.tileSize ?? GAME.TILE_SIZE;
  const startX = (level.playerStart.x + 0.5) * tile;
  const startY = level.playerStart.y * tile;
  const start = all.map((surface, index) => ({ surface, index }))
    .filter(({ surface }) => startX >= surface.left - 8 && startX <= surface.right + 8 && surface.top >= startY)
    .sort((a, b) => a.surface.top - b.surface.top)[0];
  const goal = (level.objects ?? []).find((object) => object.type === 'goal');
  if (!start || !goal) return { reachable: false, route: [], count: all.length };
  const goalX = (goal.x + 0.5) * tile;
  const goalCandidates = all.map((surface, index) => ({ surface, index }))
    .filter(({ surface }) => goalX >= surface.left - 8 && goalX <= surface.right + 8 && surface.top >= goal.y * tile)
    .map(({ index }) => index);
  const queue = [start.index];
  const previous = new Map<number, number>();
  const seen = new Set(queue);
  let goalIndex: number | undefined;
  while (queue.length && goalIndex === undefined) {
    const current = queue.shift()!;
    if (goalCandidates.includes(current)) { goalIndex = current; break; }
    for (let next = 0; next < all.length; next += 1) {
      if (seen.has(next) || !isTransitionReachable(all[current], all[next])) continue;
      seen.add(next);
      previous.set(next, current);
      queue.push(next);
    }
  }
  if (goalIndex === undefined) return { reachable: false, route: [], count: all.length };
  const indices = [goalIndex];
  while (indices[0] !== start.index) {
    const predecessor = previous.get(indices[0]);
    if (predecessor === undefined) break;
    indices.unshift(predecessor);
  }
  return { reachable: true, route: indices.map((index) => all[index]), count: all.length };
}

function reachableSurfaceIndices(level: LevelDef): Set<number> {
  const all = surfaces(level);
  const tile = level.tileSize ?? GAME.TILE_SIZE;
  const startX = (level.playerStart.x + 0.5) * tile;
  const startY = level.playerStart.y * tile;
  const start = all.findIndex((surface) => startX >= surface.left - 8 && startX <= surface.right + 8 && surface.top >= startY);
  const seen = new Set<number>();
  if (start < 0) return seen;
  const queue = [start];
  seen.add(start);
  while (queue.length) {
    const current = queue.shift()!;
    for (let next = 0; next < all.length; next += 1) {
      if (!seen.has(next) && isTransitionReachable(all[current], all[next])) {
        seen.add(next);
        queue.push(next);
      }
    }
  }
  return seen;
}

describe('jump physics and level traversal', () => {
  it('derives jump ceilings from the live controller tuning', () => {
    expect(JUMP_PHYSICS.oneJumpRisePx).toBeCloseTo(111.18, 1);
    expect(JUMP_PHYSICS.doubleJumpRisePx).toBeCloseTo(201.26, 1);
    expect(maximumJumpRise(false)).toBeCloseTo(105.84, 1);
    expect(maximumJumpRise(true)).toBeCloseTo(190.84, 1);
    expect(jumpReach(191, true)).toBeNull();
    expect(jumpReach(106, false)).toBeNull();
    expect(jumpReach(0, false)?.distancePx).toBeCloseTo(265 * (2 * 650 / 1900), 0);
    expect(jumpReach(0, false)!.distancePx).toBeCloseTo(181.08, 0);
    expect(jumpReach(0, true)!.distancePx).toBeCloseTo(291.5, 0);
    const runUpToMaxSpeed = (TUNING.maxRun ** 2) / (2 * TUNING.runAccel);
    expect(runUpToMaxSpeed).toBeCloseTo(14.64, 1);
    expect(runUpToMaxSpeed).toBeLessThan(GAME.TILE_SIZE - JUMP_PHYSICS.bodyWidthPx / 2);
  });

  for (const level of WORLDS.flatMap((world) => world.levels)) {
    it(`${level.id} has a physically reachable supported route from spawn to goal`, () => {
      const result = routeToGoal(level);
      expect(result.count, 'support surfaces were extracted').toBeGreaterThan(0);
      expect(result.reachable, `route surfaces: ${result.route.map((surface) => surface.source).join(' -> ')}`).toBe(true);
    });

    it(`${level.id} elevated platform transitions stay within the measured jump envelope`, () => {
      const all = surfaces(level);
      const reachable = reachableSurfaceIndices(level);
      const isolated = all.map((surface, index) => ({ surface, index }))
        .filter(({ surface, index }) => surface.top < (level.map.length - 2) * (level.tileSize ?? GAME.TILE_SIZE) && !reachable.has(index));
      expect(isolated.map(({ surface }) => `${surface.source} x=${surface.left} y=${surface.top}`)).toEqual([]);
    });

    it(`${level.id} enemies spawn above a safe supporting surface`, () => {
      const all = surfaces(level);
      const tile = level.tileSize ?? GAME.TILE_SIZE;
      const unsupported = (level.objects ?? [])
        .filter((object) => object.type.startsWith('enemy.'))
        .filter((object) => {
          const x = (object.x + 0.5) * tile;
          const y = object.y * tile;
          return !all.some((surface) =>
            x >= surface.left - JUMP_PHYSICS.bodyWidthPx / 2 &&
            x <= surface.right + JUMP_PHYSICS.bodyWidthPx / 2 &&
            surface.top >= y && surface.top <= y + tile * 1.5,
          );
        });
      expect(unsupported.map((object) => `${object.type}@${object.x},${object.y}`)).toEqual([]);
    });
  }
});
