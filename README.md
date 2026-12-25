# Dragon Companion (Chrome MV3 Extension)

An animated dark-fantasy dragon companion rendered with layered, articulated SVG inside an isolated Shadow DOM overlay.

## Batch 1 Scope

- Functional Chrome Manifest V3 extension (`manifest.json`)
- Shadow DOM isolated content-script overlay (`src/core/dragon-renderer.js`, `src/styles/dragon.css`)
- Layered dark-fantasy SVG character (`src/assets/dragon.svg`)
- Independent articulated parts: wings, tail segments, neck/head, jaw, eye/eyelid, legs, and torso
- Natural idle breathing, randomized eye blinking, subtle tail sway, and basic wing movement
- Reusable animation registration system (`src/core/animation-registry.js`)
- Lightweight animation preview & rig inspector (`preview/index.html`)

## Architecture

| Module | Path | Responsibility |
| --- | --- | --- |
| Shared Storage | `src/storage/shared-storage.js` | `chrome.storage.local` wrapper with `localStorage` fallback for preview |
| Dragon SVG | `src/assets/dragon.svg` | Layered vector artwork (`320x260` viewBox) with articulated IDs |
| Overlay Styles | `src/styles/dragon.css` | Shadow-DOM-scoped layout, transform origins, keyframes, reduced motion |
| Dragon Renderer | `src/core/dragon-renderer.js` | Shadow DOM mount, duplicate-init guard, responsive scaling, part lookup |
| Animation Registry | `src/core/animation-registry.js` | Channel-based animation definitions keyed by ID |
| Animation Controller | `src/core/animation-controller.js` | Concurrent channel playback, `rAF` loop, visibility & reduced-motion handling |
| Movement Engine | `src/core/movement-engine.js` | Batch 1 `rAF` hook & anchor foundation (Batch 2: walking/flying) |
| Interaction Controller | `src/core/interaction-controller.js` | Non-intrusive pointer pass-through & click blink acknowledgment |
| Behaviour Scheduler | `src/core/behaviour-scheduler.js` | Idle breathing, tail sway, wing idle, and randomized natural blinking |
| Content Script | `src/content/content-script.js` | MV3 entry point and lifecycle wiring |

## Asset Conventions & Articulated Part IDs

All articulated SVG elements use `dragon-*` IDs inside `src/assets/dragon.svg` with matching `transform-origin` coordinates in `src/styles/dragon.css`:

- `#dragon-root`, `#dragon-shadow`
- `#dragon-torso`, `#dragon-chest-plates`, `#dragon-dorsal-spines`
- `#dragon-neck-head`, `#dragon-neck`, `#dragon-head`, `#dragon-horns`, `#dragon-jaw-lower`, `#dragon-snout`
- `#dragon-eye-right`, `#dragon-eyelid-right`
- `#dragon-tail`, `#dragon-tail-base`, `#dragon-tail-mid`, `#dragon-tail-tip`
- `#dragon-wing-front`, `#dragon-wing-front-membrane`, `#dragon-wing-front-arm`
- `#dragon-wing-back`, `#dragon-wing-back-membrane`, `#dragon-wing-back-arm`
- `#dragon-leg-front-right`, `#dragon-leg-back-right`, `#dragon-leg-front-left`, `#dragon-leg-back-left`

## Registered Animation IDs

| ID | Channel | Loop | Description |
| --- | --- | --- | --- |
| `idle-breathe` | `breathing` | Yes | Subtle chest, neck, and ground shadow breathing cycle |
| `eye-blink` | `eyes` | No | Eyelid scale blink (triggered automatically or on click) |
| `tail-sway` | `tail` | Yes | Cascading 3-segment tail wave |
| `wing-idle` | `wings` | Yes | Gentle resting wing shift |
| `wing-flap` | `wings` | Yes | Full wing flap cycle (preview/testable) |

## Testing Instructions

### 1. Standalone Preview & Rig Inspector
Serve the repository root with a local static server (required so `fetch()` can load `dragon.svg` and `dragon.css`):

```bash
python -m http.server 8123
```

Open `http://localhost:8123/preview/` to test individual animations, scale, reduced-motion, page click pass-through, and articulated part IDs.

### 2. Load as Chrome MV3 Extension
1. Open `chrome://extensions` in Google Chrome.
2. Enable **Developer mode** (top right).
3. Click **Load unpacked** and select this project folder (`chromedragon`).
4. Visit any `http://` or `https://` webpage (e.g., `https://example.com`) and verify the dragon renders in the bottom-right corner without blocking page clicks.
