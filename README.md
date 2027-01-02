# Dragon Companion — Tairn (Chrome MV3 Extension)

An animated dark-fantasy dragon companion inspired by **Tairn** (*Fourth Wing*) that lives inside your browser viewport using an isolated Shadow DOM overlay.

## Current Features (Batch 1 – Phase 3)

- **Chrome Manifest V3** (`manifest.json`) with minimal permissions (`storage`).
- **Shadow DOM Isolation** (`#dragon-companion-host`, `z-index: 2147483640`, `pointer-events: none` on overlay, `pointer-events: auto` on Tairn only).
- **Normalized Multi-Pose PNG Sprites** (`src/assets/sprites/`, shared `360×280` canvas & ground baseline):
  - `tairn_idle.png` (with aligned `#dragon-sprite-eyelid` blink overlay)
  - `tairn_walk.png`, `tairn_walk_2.png` (4-frame walk cycle)
  - `tairn_fly_up.png`, `tairn_fly_mid.png`, `tairn_fly_down.png` (4-frame wingbeat cycle)
  - `tairn_sleep.png`
  - `tairn_roar.png`
- **Autonomous Behaviour State Machine** (`src/core/behaviour-scheduler.js`):
  - `idle` (breathing, randomized eye blinking, `head-observe` glances)
  - `walk` (bottom-edge patrol with automatic left/right facing flip)
  - `fly` (takeoff, airborne glide, and landing)
  - `sleep` (curled resting state after extended idle)
  - `roar` (fire-breathing roar)
- **User Interactions** (`src/core/interaction-controller.js`):
  - **Click:** Wakes Tairn if sleeping, or triggers blink + head-observe.
  - **Double-click:** Triggers **Fire Roar**.
  - **Drag & Drop:** Pick Tairn up anywhere in the viewport (flaps wings while held) and release to glide/land.
- **Accessibility & Lifecycle:** Automatically pauses `requestAnimationFrame` and timers on `document.hidden` and `prefers-reduced-motion: reduce`.

## Architecture

| Module | Path | Responsibility |
| --- | --- | --- |
| Shared Storage | `src/storage/shared-storage.js` | `chrome.storage.local` wrapper with `localStorage` fallback |
| Sprite Renderer | `src/core/sprite-dragon-renderer.js` | Primary Shadow DOM PNG sprite rig, pose preloading, facing, `translate3d` positioning |
| SVG Renderer (Alt) | `src/core/dragon-renderer.js` | Alternative articulated SVG rig (`src/assets/dragon.svg`) for preview comparison |
| Overlay Styles | `src/styles/dragon.css` | Shadow-DOM-scoped layout, crisp pixel rendering, animations, reduced motion |
| Animation Registry | `src/core/animation-registry.js` | Channel-based animation definitions keyed by ID |
| Animation Controller | `src/core/animation-controller.js` | Concurrent channel playback, `rAF` loop, visibility & reduced-motion handling |
| Movement Engine | `src/core/movement-engine.js` | Delta-time `rAF` walking, flight, landing, drag positioning, resize clamping |
| Interaction Controller | `src/core/interaction-controller.js` | Click, double-click roar, and drag-and-drop |
| Behaviour Scheduler | `src/core/behaviour-scheduler.js` | Autonomous state transitions and ambient blink/observe timers |
| Content Script | `src/content/content-script.js` | MV3 entry point and lifecycle wiring |

## Registered Animation IDs

| ID | Channel | Loop | Description |
| --- | --- | --- | --- |
| `idle-breathe` | `breathing` | Yes | Subtle chest/body breathing cycle |
| `eye-blink` | `eyes` | No | Eyelid mask blink (randomized + on click) |
| `head-observe` | `head` | No | Periodic alert head tilt/glance |
| `walk-cycle` | `locomotion` | Yes | 4-frame stride cycle (`idle` → `walk` → `idle` → `walk_2`) |
| `fly-cycle` | `locomotion` | Yes | 4-frame wingbeat (`fly_up` → `fly_mid` → `fly_down` → `fly_mid`) |
| `sleep-rest` | `locomotion` | Yes | Curled sleeping pose with slow breathing |
| `fire-roar` | `action` | No | One-shot roaring fire-breath pose |

## Testing Instructions

### 1. Standalone Preview & Rig Inspector
Serve the repository root with a local static server:

```bash
python -m http.server 8123
```

Open `http://localhost:8123/preview/` to test all behaviours (`Idle`, `Walk`, `Fly`, `Sleep`, `Fire Roar`), scale, reduced-motion, drag-and-drop, page click pass-through, and PNG Sprite vs. SVG renderer comparison.

### 2. Load as Chrome MV3 Extension
1. Open `chrome://extensions` in Google Chrome.
2. Enable **Developer mode** (top right).
3. Click **Load unpacked** and select this project folder (`chromedragon`).
4. Visit any `http://` or `https://` webpage (e.g., `https://example.com`) and verify Tairn renders without blocking page clicks.
