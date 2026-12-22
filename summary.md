# Decodify Documentation Summary

This document summarizes the six starter and hackathon guides for **Decodify** (Phaser 3 + TypeScript + Vite 2D platformer):
- `README.md`
- `docs/pdf.md`
- `docs/CHALLENGES.md`
- `docs/LEVEL_FORMAT.md`
- `docs/EXTENDING.md`
- `docs/AI.md`

---

## 1. Hackathon Overview & Rules (`README.md`, `docs/pdf.md`)

- **Event:** Decode December: Online Preliminary Hackathon (5 hours; Top 50 teams qualify for the Onsite Final).
- **Stack:** Phaser 3, TypeScript, Vite 8 (requires **Node.js 22.12+ LTS**).
- **Scoring Rubric (100% Core + up to +15% AI Bonus):**
  - **30% Gameplay & Fun:** Responsive controls, fair pacing, clear challenge curve, fun mechanics.
  - **25% Technical Execution:** Clean data-driven TypeScript, zero console errors, reliable collisions/restarts, passing `npm run check`.
  - **25% Creativity & Identity:** Original mechanics, enemies, level ideas, art, or theme (copying `Bouncer`, `Gem`, or `npc.keeper` unchanged only meets minimum baseline).
  - **20% Craft & Polish:** Visual cohesion, audio feedback, readable UI, demo video, and README.
  - **+15% Optional AI Bonus:** Runtime AI feature (dialogue, generated levels, or generated cast) over an OpenAI-compatible `/v1` or FreeLLMAPI endpoint with graceful offline fallback.

### Core Requirements (R1–R7)
- **R1 Keep the Name:** Keep `Decodify` unchanged on the Title screen, `index.html`, `README.md`, and `package.json`.
- **R2 Playable Build:** Boot cleanly and play end-to-end from Level 1 through all added/updated stages without crashes.
- **R3 New/Expanded Levels:** At least two new playable levels, or substantially reworked starter levels.
- **R4 Custom Mechanic/Entity:** At least one custom entity, hazard, or mechanic.
- **R5 Polish & Feedback:** Improved game feel, sound, visual clarity, HUD feedback, dialogue, or progression.
- **R6 README Summary:** Document added levels, custom mechanics, new controls, asset credits, and offline AI behavior in `README.md`.
- **R7 Repo, Check Gate, & Video:** Clean Git repo (no `node_modules`, no `.env.local`, no hardcoded keys in `src/`), passing `npm run check`, and a **2 to 5 minute demo video** (gameplay, architecture, and offline AI proof if applicable).
- **Judge Shortcut:** Keep the `U` key on Level Select working (`SaveManager.unlockAll(...)`) so judges can unlock all levels immediately.

---

## 2. Quick Start, Controls & CLI Commands (`README.md`, `docs/pdf.md`)

### Setup
```bash
npm install
npm run dev
```
*(On Windows PowerShell, use `npm.cmd` if script execution is blocked.)*

### Default Controls
| Action | Keys |
| :--- | :--- |
| Move | `A` / `D` or `ArrowLeft` / `ArrowRight` |
| Jump | `Space`, `W`, `Z`, or `ArrowUp` |
| Duck / Drop-through | `S` or `ArrowDown` |
| Start / Confirm | `Enter` |
| Pause / Quit to Select | `Esc` or `P`, then `Q` |
| Restart Level | `R` (press `R` twice on Title screen to reset save) |
| Live Physics Tuning Panel | `~` (backtick) |
| Unlock All Levels (Level Select) | `U` |

### Key NPM Scripts
- `npm run dev` — Start Vite dev server and `/llm` AI proxy.
- `npm run validate` — Validate all level JSON files in `src/levels/` (ignores `_`-prefixed templates).
- `npm run typecheck` — Run `tsc --noEmit`.
- `npm test` — Run Vitest unit tests.
- `npm run test:e2e` — Run Playwright smoke test.
- `npm run build` — Typecheck and bundle production assets into `dist/`.
- `npm run check` — **Full pre-submission gate**: verifies `Decodify` identity, scans `src/` for hardcoded keys, and runs `validate`, `typecheck`, `test`, and `build`.

---

## 3. Project Architecture (`README.md`, `docs/pdf.md`, `docs/EXTENDING.md`)

- `src/config/` — Game size, depth, physics `TUNING`, visual `THEMES`, worlds.
- `src/core/` — `EventBus`, entity registry (`registerEntity`), procedural canvas textures (`TEX`), animations.
- `src/content/` — `PLAYER_SPEC` & `createPlayer` (`player.ts`), custom entity registrations (`index.ts`).
- `src/entities/` — `Player`, `Enemy`, `Walker`, `Coin`, `Npc`, `Goal`, `MovingPlatform`.
- `src/levels/` — `worlds.ts` and `world1/*.json` (`1-1`, `1-2`, `_template.json`).
- `src/scenes/` — `Boot`, `Title`, `LevelSelect`, `Game`, `Hud`, `Pause`, `Result`.
- `src/systems/` — `InputManager`, `LevelManager`, `SaveManager`, `GameState`.
- `src/ui/` — `Button`, `TuningPanel`, `TouchControls`.
- `src/ai/client.ts` — Optional OpenAI-compatible `/v1` wrapper (`ask`, `askJson`, `askLines`).
- `public/assets/` & `public/audio/` — Custom PNG spritesheets and optional audio files.

---

## 4. Level Format & Validation (`docs/LEVEL_FORMAT.md`)

Levels are JSON files (e.g., `src/levels/world1/1-3.json`) imported and registered in `src/levels/worlds.ts`.

### Key Fields
- **Required:** `id` (unique string), `world` (number), `name` (string), `playerStart` (`{ x, y }` in tile coords, not inside solid), `legend` (char -> tile kind), `map` (`string[]`, rectangular, max 400×400).
- **Optional:** `theme` (`"meadow" | "cave" | "dusk"` or custom), `tileSize` (default `32`), `objects` (array), `hint` (one-line toast on entry).

### Map & Tile Kinds
- Empty tiles: `.`, space, or `_` (no legend entry needed).
- Built-in tile kinds: `solid` (`#`), `oneway` (`=`), `spike` (`^`), `spring` (`S`).
- Every row in `map` must have the exact same length.

### Built-in Object Types
- `coin` — Worth 10 points.
- `goal` — Level exit (**exactly one per level**, anchored at bottom, 96 px tall—place in empty tile above floor).
- `enemy.walker` — Patrols, turns at walls/ledges, stompable.
- `npc.keeper` — Friendly NPC; supports `name`, `lines[]`, and optional `texture`.
- `platform.moving` — Glides back and forth (`dx`, `dy` in tiles, `speed`).
- Unknown object types log a warning and are skipped without crashing.

### Runtime Levels
Levels can also be created/fetched dynamically at runtime and launched via:
```ts
if (validateLevel(candidate).errors.length === 0) {
  registerLevel(candidate);
  this.scene.start('Game', { levelId: candidate.id });
}
```

---

## 5. Extending the Game (`docs/EXTENDING.md`, `docs/CHALLENGES.md`)

The starter is designed around modular seams so you rarely need to touch `LevelManager` or core scene loops:

1. **NPCs:**
   - *Data-only:* Add `"type": "npc.keeper"` with `name`, `lines`, and optional `texture` (32×32 PNG preloaded in `PreloadScene`) in level JSON.
   - *New type:* Register via `registerEntity('npc.custom', ...)` in `src/content/index.ts`.
   - *Dynamic dialogue:* Call `npc.setLines([...])` at runtime.
2. **Enemies:**
   - Subclass `Enemy` (`src/entities/Enemy.ts`), implement `tick(time, delta)`, set body size/offset, and **call `scene.groups.enemies.add(this)` in the constructor** (otherwise it falls through floors and cannot be stomped).
   - Register in `src/content/index.ts`.
3. **Hero Art & Movement:**
   - *Art:* 256×32 PNG (eight 32×32 frames: `0 idle | 1-4 run | 5 jump | 6 fall | 7 hurt`), preload in `PreloadScene`, update `PLAYER_SPEC.texture` in `src/content/player.ts`.
   - *Movement:* Subclass `Player` in `src/content/player.ts` and return it from `createPlayer`. `Player` exposes `tryAirJump()` for double/triple jumps, or override `update()` for dashes/glides.
4. **Pickups:**
   - Subclass `Coin` (e.g., `Gem` with `bonusScore`) to reuse `scene.groups.coins`, or create a new group in `WorldGroups` + `GameScene` for non-score pickups (hearts, keys).
5. **Themes:**
   - Add a new `ThemeName` in `src/types.ts` and color palette (`sky`, `hillFar`, `hillNear`, `cloud`, `accent`) in `src/config/theme.ts`.
6. **Physics Tuning:**
   - Tune live with `~`, then copy final numbers into `TUNING` in `src/config/physics.ts` and press `0` in the panel to clear `localStorage` overrides.
7. **Audio (Challenge 11):**
   - Base game ships silent. Add files to `public/audio/`, preload in `PreloadScene`, guard playback with `scene.sound.get(key)`, start music only after the first user gesture (`keydown`), and add a persisted mute toggle (`M`). Game must still boot and play if audio files are missing.

### Guided Challenges Roadmap (`docs/CHALLENGES.md`)
- **Challenges 1–6 (Core Baseline, ~2–3h):** Place an NPC, write a new enemy (`Bouncer`), build level `1-3`, replace hero art, tune jump physics, add a `Gem` collectible.
- **Challenges 7–11 (Identity & Polish):** Custom theme (`night`), double jump (`tryAirJump`), full custom level/cast/art, and opt-in SFX/music with mute toggle.
- **Challenge 12 (AI Bonus):** Dynamic dialogue, generated level, or generated cast.

---

## 6. Optional AI Integration (+15% Bonus) (`docs/AI.md`)

### Setup
- Uses `src/ai/client.ts` (`ask`, `askJson`, `askLines` with a 25s timeout) and Vite's `/llm` dev proxy.
- Configure `.env.local` (never committed; copy from `.env.example`) for **FreeLLMAPI** (`http://localhost:3001`) or any OpenAI-compatible `/v1` endpoint:
  ```dotenv
  VITE_AI_BASE_URL=/llm/v1
  VITE_AI_API_KEY=your-unified-key
  VITE_AI_MODEL=auto
  FREELLMAPI_URL=http://localhost:3001
  ```
- Verify in browser console: `await fetch('/llm/v1/models').then(r => r.status)` -> `200`.

### Reference Patterns (Pick One Strong Demo)
- **Demo A — Dynamic Dialogue:** Call `askLines` after level build with level name/theme/NPC role, then update via `npc.setLines(lines)` (guarding with `npc.active`).
- **Demo B — Procedural Level:** Call `askJson<LevelDef>` with a strict schema + `validateLevel(value, 'generated').errors.length === 0` type guard, retry once with errors if invalid, then `registerLevel` and `scene.start('Game', { levelId })`.
- **Demo C — Generated Cast:** Call `askJson` for an array of `{ name, role, lines }` and place them as NPCs in a level.

### Non-Negotiable AI Rules
1. **Fallback First:** The game must boot, play, and complete normally when the AI gateway is offline or returns errors/timeouts (`ask*` returns `null` safely without throwing).
2. **Never Await in the Game Loop:** Fire async requests in the background and apply results when ready.
3. **Validate Everything:** Always run `validateLevel` / type guards on model output.
4. **No Keys in Git:** Never commit `.env.local` or hardcode API keys in `VITE_*` variables for production bundles (use a serverless proxy if deploying).
5. **Demo the Failure:** Show the game running with the AI server switched off.
