# Dragon Companion (Tairn) — Project Context

## Vision
A Chrome Manifest V3 extension featuring **Tairn** (inspired by *Fourth Wing* — obsidian-black scales, amber-gold eyes, battle-notched wings, and a spiked Morningstartail) living inside the browser viewport as an interactive, autonomous companion.

## Design & Architecture Evolution
1. **Batch 1 (SVG Foundation):** Built a modular MV3 architecture with Shadow DOM isolation, channel-based `AnimationRegistry` / `AnimationController`, `requestAnimationFrame` loop, and a layered SVG rig (`src/assets/dragon.svg`). Documented in `BATCH_1_AUDIT.md`.
2. **Pixel-Art Experiment (`exp/pixel-tairn` branch):** Tested a `64×52` procedural ASCII pixel-art `<canvas>` renderer (`PixelDragonRenderer`). Concluded hand-coded ASCII matrices lacked visual fidelity compared to illustrated pixel sprites.
3. **Batch 2 (Current `main` — Multi-Pose PNG Sprites & Behaviours):**
   - Pivoted default rendering to `SpriteDragonRenderer` (`src/core/sprite-dragon-renderer.js`) using transparent pixel-art PNG sprites in `src/assets/sprites/`.
   - Kept `DragonRenderer` (`src/assets/dragon.svg`) in the repo for side-by-side comparison in `preview/index.html`.

## Current Capabilities (Batch 1 + Batch 2)
- **Shadow DOM Isolation:** `#dragon-companion-host` (`z-index: 2147483640`, `pointer-events: none`) ensures zero CSS leaks and zero interference with host webpage clicks (`pointer-events: auto` on `#dragon-sprite-rig` only).
- **Multi-Pose Sprites (`src/assets/sprites/`):**
  - `tairn_idle.png` (with aligned `#dragon-sprite-eyelid` blink overlay)
  - `tairn_walk.png`
  - `tairn_fly_up.png` / `tairn_fly_down.png`
  - `tairn_sleep.png`
  - `tairn_roar.png` (open-jaw fire breath)
- **Autonomous State Machine (`src/core/behaviour-scheduler.js`):** Cycles between `idle` (breathing, randomized blinking, `head-observe` glances), `walk` (bottom-edge patrol), `fly` (takeoff, airborne glide, landing), `sleep`, and `roar`.
- **Locomotion (`src/core/movement-engine.js`):** Delta-time `rAF` movement, automatic left/right facing flip, and viewport-resize clamping.
- **Interactions (`src/core/interaction-controller.js`):**
  - **Click:** Wakes Tairn from sleep or triggers blink + head-observe.
  - **Double-click:** Triggers `fire-roar`.
  - **Drag & Drop:** Pick Tairn up (flaps while held) and release to glide/land.
- **Accessibility & Lifecycle:** Pauses timers and `rAF` when `document.hidden` is true or `prefers-reduced-motion: reduce` is active.

## Branches
- `main`: Active Batch 2 implementation (`SpriteDragonRenderer` + multi-pose PNG sprites + behaviours).
- `exp/pixel-tairn`: Archived `64×52` procedural `<canvas>` pixel-art experiment.

## Next Steps (Batch 3+ Roadmap)
- **DOM Element Perching:** Detect visible page headers/cards and allow Tairn to land and perch on them.
- **Extension Popup UI:** Quick controls for scale, autonomous mode toggle, sleep/wake, and summon roar.
- **Richer Sprite Frames:** Add intermediate walk/flight frames for smoother cycles.
- **Interactive Chrome Extension QA:** Verify unpacked loading on `chrome://extensions` across live websites.
