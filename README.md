# Veil of Ash

A Japanese-inspired shadow-action platformer built with Phaser 3, TypeScript and Vite. All ten stages have redesigned layouts. See [level design notes](docs/LEVEL_REDESIGN.md) for the route through each stage.

## Run

Install Node.js 22.12 or newer, then install the locked dependencies and start development:

    npm install
    npm run dev

Open the address printed by Vite. For the production version, run `npm run build` and `npm run preview`.

## Controls

- A/D or left/right arrows to move
- Space, W, Z or up arrow to jump; press again in the air to double jump
- E to talk to a nearby NPC
- J for a short-range Katana Slash
- K to throw a fast Shuriken (it breaks on impact)
- F for a short-range shadow pulse
- Q for a brief invulnerable dash
- G for a traveling shadow echo
- H for a stronger area surge
- Esc or P to pause
- R twice during play to restart

Touch controls appear on coarse-pointer devices. The pause menu provides audio, wanderer and level-selection settings. Start Game opens level selection with the most recently unlocked stage highlighted.

Katana Slash has a 420 ms cooldown; Shuriken Throw has a 560 ms cooldown. Both can damage patrols and the final boss. Shuriken also disappears on contact with an enemy, boss, platform or level boundary.

## Journey

1. Village Outskirts
2. Bamboo Trail
3. Bamboo Crossing
4. Temple Ridge
5. Ashen Pass
6. Fallen Castle
7. Moonlit Grove
8. Cinder Caverns
9. Sanctum Approach
10. Eclipse Reckoning

The Shadow Master awaits in the final arena. Watch the ground warnings, jump or dash through danger, and use shadow abilities or descending stomps to deal damage. At low health, the Shadow Master adds faster, repeated ground pulses.

Progress remains in browser local storage. A save with the old final stage completed also unlocks the next stage.

## Checks

    npm run typecheck
    npm test
    npm run validate
    npm run build

For browser tests, install Chromium with `npx playwright install chromium`, then run `npm run test:e2e`. Set PLAYWRIGHT_CHROME_PATH to use an existing Chrome executable. There is no lint command configured.

## Project layout

- src/levels contains maps and progression
- src/entities contains characters, hazards and the boss
- src/systems contains controls, shadow abilities and saves
- src/core contains artwork, backgrounds and audio
- src/scenes contains game, HUD and menu scenes
- tests contains unit and browser tests

