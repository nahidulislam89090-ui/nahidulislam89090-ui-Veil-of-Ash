DECODIFY
DECODE DECEMBER: ONLINE PRELIMINARY HACKATHON

Platformer engineering challenge. Expand the 2-level starter with new stages, original mechanics, polish, and optional AI features in 5 hours.

Duration: 5 Hours | Cutoff: Top 50 Teams | Stack: Phaser 3, TS, Vite | Scoring: 100% + 15% AI

=====================================================
SECTION 1: PROBLEM OVERVIEW AND SETUP
=====================================================
Decodify is the starter platformer for the Decode December: Online Preliminary Hackathon. You have 5 hours to turn this working 2-level starter into an original, polished game. The Top 50 teams qualify for the Onsite Final.

Movement physics, level validation, unit tests, sprite rendering, sound synth, a live tuning panel, and an optional AI wrapper are already built. Focus your time on level design, original mechanics, feel, UI, or AI features.

Prerequisites
- Node.js 22.12+ LTS (required by Vite 8; check via node -v).
- A modern browser (Chrome, Edge, or Firefox) and a code editor.
- Optional: FreeLLMAPI or any OpenAI-compatible /v1 endpoint for the AI Bonus Track.

Quick Start
  $ npm install
  $ npm run dev
Open the Vite URL in your browser, click the canvas if needed, and press Enter twice to move past Title and Level Select into Level 1.

Windows PowerShell Note: If PowerShell blocks npm scripts, run npm.cmd instead: npm.cmd install, npm.cmd run dev, and npm.cmd run check.

=====================================================
SECTION 2: CORE REQUIREMENTS (R1 to R7)
=====================================================
Every submission must stay playable from Level 1 through your added stages and meet these seven deliverables:

R1 Keep the Name: Decodify
Keep "Decodify" unchanged on the Title screen, browser tab (index.html), README.md, and package.json.

R2 Playable Build
Boot cleanly and play end-to-end from Level 1 through every new or updated stage with zero crashes.

R3 New or Expanded Levels
Build at least two new playable levels, or substantially rework starter levels with fresh layouts and pacing.

R4 Custom Mechanic or Entity
Add at least one custom entity, hazard, or mechanic. Starter examples (Bouncer, Gem) live in docs/CHALLENGES.md.

R5 Polish and Feedback
Improve game feel, sound, visual clarity, HUD feedback, dialogue, or progression flow.

R6 README Summary
List added levels, custom mechanics, new controls, asset credits, and offline AI behavior in README.md.

R7 Repository, Check Gate, and Video
Submit a clean repository passing npm run check plus a 2 to 5 minute demo or explanatory video covering gameplay and key code changes.

-----------------------------------------------------
COMPETITION RULES AND ORIGINALITY
-----------------------------------------------------
ALLOWED
- AI coding assistants (Cursor, Copilot, Claude, ChatGPT, etc.) for code, tests, or assets.
- Modifying any starter module, physics values, scenes, shaders, audio, or UI.
- Self-made, free, or open-licensed sprites, tiles, fonts, and audio with attribution in README.md.
- Local or remote LLMs for the AI Bonus Track, with working offline fallback.

NOT ALLOWED
- Hardcoding API keys in src/, or committing .env.local or node_modules.
- Submitting a game that crashes, hangs, or softlocks when an AI server is offline.
- Copying another team's work or submitting unchanged starter levels as new work.

Originality Rule on Starter Walkthroughs:
Copying Bouncer or Gem unchanged from docs/CHALLENGES.md satisfies only minimum R3/R4. Higher Creativity and Identity (25%) scores go to original entities, distinct level concepts, custom puzzles, and cohesive worlds.

=====================================================
SECTION 3: HOW TO BUILD (WORKFLOW)
=====================================================
Ship one small change in the browser early, then iterate in short verifiable loops.

01 Play Starter and Read Guides
   Beat Level 1 and Level 2, press ~ to test live physics tuning, and read docs/CHALLENGES.md and docs/EXTENDING.md.
02 Pick Two Complementary Tracks
   Focus on two or three tracks (such as Levels + Custom Mechanics, or Mechanics + AI) rather than rewriting the engine.
03 Validate Levels and Types Often
   Run npm run validate after editing level JSON files and keep npm run check green at every milestone.
04 Freeze Features 45 Minutes Early
   Use the final 45 minutes to record your 2 to 5 minute video, update README.md, and verify a clean npm run check.

Timeline:
- HOUR 1: Play and Plan. Run starter, pick scope, first edit.
- HOURS 2 TO 4: Build and Validate. Levels, entities, polish, AI fallbacks.
- FINAL 45 MIN: Record and Submit. Video walkthrough, README, check gate.

-----------------------------------------------------
FIVE BUILD TRACKS
-----------------------------------------------------
TRACK A: Level Design and Worldbuilding
Multi-stage worlds, secret paths, vertical climbs, locked gates, NPC lore, checkpoints, and custom tile themes.
Files: src/levels/, src/config/worlds.ts, src/config/theme.ts, docs/LEVEL_FORMAT.md

TRACK B: Custom Entities and Mechanics
Original hazards, moving platforms, switches, dash pads, grapple points, collectibles, enemies, or boss fights.
Files: src/entities/, src/systems/, src/scenes/GameScene.ts

TRACK C: Visual Polish, Audio, and Juice
Particles, hitstop, camera framing, custom sprite animations, synth sound effects, and reactive HUD feedback.
Files: src/ui/, src/scenes/HudScene.ts, src/content/, docs/ASSETS.md

TRACK D: UI, Flow, and Accessibility
Speedrun timers, run stats, assist toggles, remappable controls, and sharper Title, Select, Pause, and Result screens.
Files: TitleScene.ts, LevelSelectScene.ts, PauseScene.ts, SaveManager.ts

TRACK E (OPTIONAL BONUS): AI-Driven Gameplay Features (+15%)
Reactive NPC dialogue, schema-validated procedural rooms, or adaptive hints via src/ai/client.ts with safe offline fallbacks.
Files: src/ai/client.ts, src/ai/, docs/AI.md

=====================================================
SECTION 4: OPTIONAL AI TRACK (+15%)
=====================================================
AI integration is optional. Entries without AI can still win or reach the Top 50 through gameplay, execution, and craft. Well-built AI features earn up to +15% bonus points.

Client Wrapper and Endpoint Setup
src/ai/client.ts exports ask, askJson, and askLines with a 25-second timeout (25_000 ms). Vite proxies /llm/v1 during dev, or point .env.local (never committed) to FreeLLMAPI or any OpenAI-compatible /v1 server:
  VITE_AI_BASE_URL=/llm/v1
  VITE_AI_API_KEY=
  VITE_AI_MODEL=auto
  FREELLMAPI_URL=http://localhost:3001

Reference Patterns in docs/AI.md
- Demo A: Dynamic NPC Lines. Generate lines reacting to deaths, shards, or pace and apply them via Npc.setLines().
- Demo B: Procedural Levels. Generate room JSON and verify every layout with validateLevel() before calling registerLevel().
- Demo C: Adaptive Hints. Offer context-aware tips when players get stuck in one area, or tune challenge parameters dynamically.

MANDATORY OFFLINE FALLBACK RULE:
Judges run builds without your .env.local or API keys. Every AI feature must handle timeouts and network errors cleanly and fall back to cached dialogue, deterministic presets, or static templates so gameplay never stalls.

=====================================================
SECTION 5: DELIVERABLES AND DEMO VIDEO
=====================================================
Submit all required items before the 5-hour deadline closes:
01 Source Repository: Clean Git repository based on Decodify, excluding node_modules and .env.local.
02 Passing npm run check: Must exit 0 (identity, secret scan, level validation, typecheck, tests, build).
03 Updated README.md: Summary of levels, mechanics, new controls, asset credits, and offline AI behavior.
04 2 to 5 Minute Demo Video: Screen recording with clear voiceover or captions showing gameplay and code.
05 Optional Live URL: Hosted static build on Vercel, Netlify, or GitHub Pages.

Recommended 5-Minute Video Structure (40% Gameplay, 30% Architecture, 20% AI Proof, 10% Closing)
- 0:00 to 2:00 Live Gameplay: Play through your new stages and showcase custom mechanics, audio, and UI changes live.
- 2:00 to 3:30 Technical Architecture: Walk briefly through key TypeScript files, custom entities, level data, or unit tests.
- 3:30 to 4:30 AI and Offline Proof: If using Track E, show live AI behavior, then disconnect the server to prove fallback.
- 4:30 to 5:00 Closing Summary: Highlight what makes your entry distinct and anything subtle judges should check.

=====================================================
SECTION 6: JUDGING CRITERIA AND SCORING (100% + 15%)
=====================================================
30% Gameplay and Fun: Responsive controls, fair pacing, clear challenge curve, and fun custom mechanics.
25% Technical Execution: Clean TypeScript, reliable collisions and restarts, green npm run check, and unit tests.
25% Creativity and Identity: Original mechanics, fresh level ideas, and distinct identity beyond copying docs/CHALLENGES.md.
20% Craft and Polish: Visual cohesion, audio feedback, readable UI, and a clear demo video and README.
+15% Optional Bonus (AI Integration): Useful AI feature over an OpenAI-compatible /v1 or FreeLLMAPI endpoint with verified offline fallback.


=====================================================
SECTION 7: DEFAULT KEYBOARD CONTROLS
=====================================================
Inputs live in src/systems/InputManager.ts and scene handlers. Document any added keys in README.md.

Movement and platforming
- ArrowLeft / ArrowRight or A / D: Move left and right (also navigates Level Select)
- Space, Z, W, ArrowUp: Jump (and confirm selection on Title and Level Select)
- ArrowDown or S: Duck / drop-through intent on one-way platforms

Game flow and menus
- Enter: Start game, launch selected level, or advance Result screen
- R: Restart current level (on Title screen: resets saved progress)
- Esc or P, then Q: Pause or resume gameplay; press Q in Pause menu to quit to select

- ~ / `: Toggle live physics and movement tuning panel during gameplay

-----------------------------------------------------
PROJECT MAP AND CLI COMMANDS
-----------------------------------------------------
Starter codebase directories
- src/config/: Constants, physics tuning, visual themes, worlds.
- src/entities/: Player, NPCs, shards, hazards, custom actors.
- src/levels/: Level JSON files and level registry exports.
- src/scenes/: Boot, LevelSelect, Game, Hud, Pause, Result.
- src/systems/: InputManager, LevelManager, SaveManager, GameState.
- src/ai/: client.ts OpenAI-compatible /v1 helper.

Included guides in docs/
- CHALLENGES.md: Guided walkthroughs (Bouncer, Gem).
- EXTENDING.md: Adding scenes, systems, entities, and HUD UI.
- LEVEL_FORMAT.md: Tilemap JSON schema and validation rules.
- AI.md: AI wrapper, proxy setup, and Demo A/B/C patterns.
- TUNING.md, ASSETS.md, CHARACTERS.md: Feel and sprites.

NPM scripts
- npm run dev: Start Vite dev server and the /llm AI proxy.
- npm run validate: Validate level JSON dimensions, spawns, exits, and refs.
- npm run test: Run Vitest unit tests for registry, math, validation, saves.
- npm run typecheck: Check strict TypeScript types across src/ via tsc --noEmit.
- npm run build: Typecheck and bundle production assets into dist/.
- npm run check: Full pre-submission gate: checks Decodify identity, scans src/ for hardcoded keys, then runs validate, typecheck, test, and build.

=====================================================
SECTION 8: PRE-SUBMISSION CHECKLIST (final 30 min)
=====================================================
- Keep the Name: Confirm Decodify appears unchanged on Title screen, browser tab, package.json, and README.md.
- Check Gate Green: Run npm run check (or npm.cmd run check on Windows) and verify exit code 0.
- Full Playthrough: Play Level 1 through your final stage in a fresh tab, checking jumps, checkpoints, restarts (R), and pause.
- Clean Repo: Confirm zero hardcoded keys in src/ and neither .env.local nor node_modules is committed.
- Offline AI Fallback: If using Track E, stop the AI endpoint and confirm smooth offline play without crashes.
- README Updated: Document added levels, mechanics, new controls, and asset credits in README.md.
- Demo Video Ready: Confirm your 2 to 5 minute walkthrough plays cleanly with working audio or captions and accessible permissions.

Remember: Verify your repository with npm run check, play through every added stage, test offline fallbacks if using AI, and record a clear 2 to 5 minute walkthrough. Good luck competing for the Top 50 Onsite Final seats.
