# Chrome Dragon — Complete Project Audit & Knowledge Handover

**Audit date:** 2027-01-02  
**Project:** Chrome Dragon (repository `chromedragon`; manifest product name "Dragon Companion"; character currently named "Tairn")  
**Repository:** `C:\Users\anubh\Desktop\My Projects\chromedragon`  
**Audited revision:** `main` @ `65ef6f8e25a6abf7ec5a385701fbc8d818b043b9` (working tree clean at audit start)  
**Branches present:** `main`, `exp/pixel-tairn` (archived experiment; remotes `origin/main`, `origin/exp/pixel-tairn`)  
**Audit policy:** Inspection and documentation only. No source, asset, configuration, dependency, or Git state was modified. The only file added to the project is this document. Temporary inspection artifacts (contact sheets, zoom crops, screenshots) were written outside the project in the OS temp folder.

**Evidence classification used throughout:**

- **CONFIRMED** — supported by source code, configuration, asset measurement, or a reproducible check run during the audit.
- **OBSERVED** — personally inspected in the running preview (local static server + Chromium-based in-app browser at viewport 897×670, default preview scale 1.2× → stage 232×180.4 px) or visually inspected in the actual raster/vector assets.
- **POTENTIAL** — suspected issue or recommendation requiring further investigation.
- **UNKNOWN** — insufficient information to conclude.

> **Important limitation up front:** The project was **not** loaded as an unpacked Chrome extension during this audit. The Batch 1 audit (`BATCH_1_AUDIT.md:97`) also left interactive `chrome://extensions` verification as `PENDING`. All runtime observations below come from the standalone preview (`preview/index.html`) served over `http://127.0.0.1:8123/`, not from a live page injected by the MV3 content script. Code inspection of extension-only paths is marked CONFIRMED as *code behavior*, not as runtime verification. Animation sequences were sampled programmatically and inspected via static rendered screenshots; no frame-by-frame motion playback was recorded, so judgments about "smoothness" are limited to geometry/sequencing evidence and are labeled accordingly.

---

## 1. Executive Summary

Chrome Dragon is a **Manifest V3 Chrome extension prototype** that injects an autonomous, draggable dark-fantasy dragon companion (currently themed as **Tairn**, inspired by *Fourth Wing*) into an isolated Shadow DOM overlay on every `http://` / `https://` page. The intended experience is a small, intelligent, expressive companion living in the browser viewport that idles, breathes, blinks, looks around, walks along the bottom edge, flies, sleeps, roars fire, and responds to click / double-click / drag-and-drop without interfering with the host page.

### What exists today

| Area | State |
|---|---|
| MV3 extension scaffolding | Present and complete enough to load unpacked (manifest valid; no background worker, no popup/options, no toolbar action). **Real Chrome injection remains unverified.** |
| Runtime architecture | Clean, modular vanilla-JS modules (IIFEs on `globalThis.DragonCompanion`): Shadow DOM renderer, channel-based animation registry/controller, movement engine, interaction controller, behaviour scheduler, storage wrapper. No build step, no dependencies, no tests. |
| Active renderer | `SpriteDragonRenderer` swaps **full-frame 360×280 PNG images** inside a `<img>` tag, with whole-image CSS transforms for secondary motion and a small `<div>` eyelid overlay for blinking. |
| Alternative renderer | `DragonRenderer` renders an articulated 320×260 SVG (`src/assets/dragon.svg`, 38 IDs, 25 articulated IDs). Kept only for preview comparison; not used by the content script. |
| Character artwork | Semi-realistic dark-fantasy illustration of a **fierce obsidian wyvern** with **amber-orange eyes** and a **spiked Morningstartail mace**. It does **not** match the newly stated creative direction (emerald eyes, oversized expressive head, compact approachable wyvern, small dorsal spikes, simple tapered tail, 100–130 px height). |
| Animation assets | 8 root sprites + 12 walk frames (all 360×280 RGBA PNG, binary alpha). 18 active pose files (~1.16 MB total); 2 orphaned legacy walk sprites. Three unique flight poses. One sleep pose. One roar pose. No idle frames, no takeoff/landing frames, no perch frames. |
| Animation quality | The architecture works mechanically, but **the current sprite set cannot produce coherent animation**: flight frames differ by up to 55 px vertically and 110 px in height; walk frames drift 9 px in baseline and are ~7% taller than idle; the blink overlay is geometrically misaligned with the eye; idle tail/wing animations are no-ops in sprite mode; all secondary motion is whole-image scaling/rotation. |
| Behaviour | Autonomous state machine (`idle` / `walk` / `fly` / `sleep` / `roar` / `drag`) works in the preview; state transitions and movement were observed. Several lifecycle/edge-case bugs exist (tab-hidden during sleep/roar can strand the state; reduced-motion/pause freezes landing callbacks). |
| Interaction | Click, double-click roar, drag-and-drop implemented. **OBSERVED** that the entire 232×180 px rectangular rig intercepts pointer hits, including transparent corners, contradicting the README's "outside the dragon silhouette" claim. |
| Preview | Standalone preview boots cleanly with **zero console errors**; controls, state log, renderer toggle, theme toggle, scale slider, part inspector present. Some preview-only rough edges (stale docs, never-cleared interval, scale storage never read back). |

### Headline conclusions

1. **The product idea and the module boundaries are sound and worth keeping.** The Shadow DOM isolation, channel-based animation controller, movement engine, and preview harness are a good foundation for experimentation.
2. **The current dissatisfaction with the 2D sprite approach is explained by concrete, mostly fixable pipeline failures as well as a genuine ceiling of full-frame pose swapping.** The biggest immediate causes are asset registration/normalization failures (especially fly and walk), single-pose "animations" being faked with whole-image CSS transforms, a misaligned blink overlay, and an art set that was produced pose-by-pose rather than from one consistent character rig.
3. **There is a clear creative-direction conflict to resolve before new art is commissioned:** the existing project is explicitly "Tairn from *Fourth Wing*" (amber-gold eye, heavy spiked Morningstartail mace, battle-scarred, fierce), while the new brief describes a different companion concept (emerald eyes, compact, slightly oversized expressive head, short neck, small dorsal spikes, approachable, semi-realistic fantasy). Both cannot be satisfied by the same asset set.
4. **Do not jump straight to a rewrite.** First freeze the current state, measure/verify the extension in real Chrome, fix the lifecycle and interaction defects, and run small, isolated 2D / 2.5D / 3D character experiments against a single consistent master design. Full 3D is the most capable but carries the heaviest asset, runtime, and extension-integration cost; 2.5D layered cut-out rigging is the most plausible middle path if a single layered master illustration can be produced; 2D can still succeed if a proper master-and-rig sprite pipeline replaces pose-by-pose generation.

---

## 2. Product Understanding

### 2.1 Original product intention

Sources: `README.md` (first line and Batch 1/2 feature lists), `CONTEXT.md` (Vision), `SPRITE_SPEC.md`, commit messages, `BATCH_1_AUDIT.md`.

- A **Chrome Manifest V3 extension** placing an animated dragon companion inside the browser viewport on ordinary webpages via an isolated **Shadow DOM overlay**.
- Current documented theme: **"Tairn"** from *Fourth Wing* — "obsidian-black scales, amber-gold eyes, battle-notched wings, and a spiked Morningstartail" (`CONTEXT.md:4`); "intelligent, expressive" implied by the companion framing; later brief asks for "approachable" rather than a monster.
- The dragon is intended to be **alive in the browser**: autonomous behaviour (idle, patrol walking along the bottom edge, flight with takeoff/glide/landing, curling up to sleep after inactivity, occasional fire roar), ambient breathing/blinking/glancing, and direct manipulation (click to wake/acknowledge, double-click to roar, drag to pick up and glide/land).
- Must **not interfere with normal webpage use**: Shadow DOM encapsulation, `pointer-events` only on the dragon, click-through elsewhere, pause on hidden tab / reduced-motion preferences.
- Documented roadmap (`CONTEXT.md:33-37`): DOM element perching (land on visible headers/cards), extension popup UI (scale, autonomous toggle, sleep/wake, summon roar), richer animation frames, live Chrome extension QA.

### 2.2 New creative direction stated in this audit brief (not yet reflected in assets)

The brief now describes the intended visual direction as a **distinctive, semi-realistic fantasy browser companion**:

- Charcoal-black dragon with subtle graphite highlights.
- **Expressive emerald-green eyes**.
- **Compact wyvern-inspired anatomy**, **slightly oversized expressive head**, **short flexible neck**, **compact torso**.
- **Two backward-curving horns**.
- **Large bat-like wings with visible fingers and membranes**.
- Four clawed legs; long, **tapered** and articulated tail; **small** dorsal spikes.
- Intelligent, expressive, approachable — not a generic cartoon dinosaur or intimidating monster.
- Readable at roughly **100–130 px rendered height**.
- Broad exploration: 2D / 2.5D / full 3D.

### 2.3 Comparison: intention vs current implementation vs future direction

| Dimension | Original / documented intention | Current implementation (`main` @ 65ef6f8) | Future direction documented | Unclear areas |
|---|---|---|---|---|
| Identity | Tairn (*Fourth Wing*): obsidian, amber-gold eyes, Morningstartail (`CONTEXT.md`, `SPRITE_SPEC.md`, `BATCH_1_AUDIT.md` first SVG had emerald eye, upgraded SVG & sprites have amber) | Fierce detailed obsidian wyvern: amber-orange eye, huge spiked mace tail, heavy jagged dorsal spikes, small angular head, long neck, big battle-scarred wings | Brief now says emerald eye, compact wyvern, oversized expressive head, small spikes, approachable. `CONTEXT.md` does not mention any of this | Is "Tairn/IP reference" still the target, or a new original character? Which eye colour and tail design is canon? |
| Visual style | "crisp 64-bit dark-fantasy pixel art" (`SPRITE_SPEC.md`), "tight pixel clusters, sharp 1px outlines, no blurry gradients" | High-detail digital illustration with 2,000–6,700 colours per sprite and hard 0/255 alpha; rendered with `image-rendering: pixelated` | Semi-realistic fantasy companion (brief); options 2D / 2.5D / 3D under evaluation | Whether pixel-art or illustrated look is still wanted; what 2.5D means for this product |
| Rendered size | Brief: readable at 100–130 px height | Default `baseWidth` 220 px → ~171 px height (scale 1); preview 1.2× → 232×180 px; responsive factor 0.72–1.0 | Not documented | Target on-screen size and scale range |
| Animation approach | Layered articulated SVG rig (Batch 1) → multi-pose PNG sprites (Batch 2); `SPRITE_SPEC.md` plans consistent multi-frame cycles generated from a reference | Full-frame raster pose swaps + whole-image CSS transforms + 1 blink overlay; 1 idle pose, 12 walk poses, 3 unique fly poses, 1 sleep pose, 1 roar pose | "Richer sprite frames" (`CONTEXT.md`); current audit brief asks to evaluate 2D vs 2.5D vs 3D | Chosen long-term rendering approach; whether articulated rig returns |
| Personality expression | "Intelligent, expressive companion"; glances, blinking, tail/wing motion | Random autonomous states; blink (misaligned), whole-sprite wobble for "observe", no tail/wing idle motion in sprite mode, no gaze/cursor awareness, no perching, no sound | Perching, popup controls, richer frames | What personality behaviours are required for v1; sound? speech? page awareness? |
| Distribution / UX | Chrome MV3 extension, minimal permissions | Manifest valid, content script on all http/https; no background, popup, options, or action; real Chrome loading unverified | Popup UI in roadmap | How users install, configure, pause, or uninstall; Chrome Web Store expectations; multi-tab semantics |
| Privacy / footprint | "zero CSS leaks", "does not interfere" | Shadow DOM open, overlay injected on all sites, 1.16 MB sprites preloaded per tab, web-accessible resources exposed to all sites, full rectangular click-blocking hitbox | Not documented | Whether open/closed shadow root is acceptable; resource exposure/performance budget |

### 2.4 What "the dragon companion is supposed to do" — reconciled view

The documentation consistently describes an **autonomous ambient companion** with occasional user interaction rather than a game or productivity tool. It is decorative/emotional-value software: something that makes browsing feel inhabited. There is **no documented lore, dialogue, task assistance, or productivity feature**. The current implementation captures the "ambient motion" intent in a rudimentary way; the companion lacks the expressive face/eye/head/tail articulation and page-awareness that would make it feel intelligent or personable. The brief's emphasis on expressiveness and approachability implies a shift from "cool dark-fantasy monster" toward "endearing character" — a change not yet planned in the repo.

---

## 3. Complete Project Architecture

### 3.1 High-level system diagram

```mermaid
flowchart LR
    subgraph Browser["Host webpage (http/https)"]
        PAGE["Page DOM / events / scroll / resize"]
        HOST["div#dragon-companion-host\n(shadow root, fixed, z 2147483640)"]
    end

    subgraph CS["Content script isolated world (MV3)"]
        INIT["content-script.js\ninitDragonCompanion()"]
        STORE["SharedStorage\nchrome.storage.local / localStorage"]
        REG["AnimationRegistry\n10 animation definitions"]
        CTRL["AnimationController\nchannels + rAF loop + visibility/reduced-motion"]
        REN["SpriteDragonRenderer\nShadow DOM + img + eyelid div"]
        ALT["DragonRenderer\n(SVG alt, loaded but unused in extension)"]
        MOVE["MovementEngine\nwalk / fly / land / drag rAF subscriber"]
        INT["InteractionController\npointerdown/move/up + dblclick"]
        SCHED["BehaviourScheduler\nidle/walk/fly/sleep/roar/drag state machine"]
        CSS["dragon.css\nfetched as text, injected into shadow root"]
        ASSETS["PNG sprites 360×280\n+ dragon.svg (web-accessible)"]
    end

    INIT --> STORE
    INIT --> REN
    INIT --> REG
    INIT --> CTRL
    INIT --> MOVE
    INIT --> SCHED
    INIT --> INT
    REN --> HOST
    REN --> CSS
    REN --> ASSETS
    ALT -. "preview only" .-> ASSETS
    CTRL --> REG
    CTRL --> REN
    CTRL -->|"frame callbacks"| MOVE
    SCHED --> CTRL
    SCHED --> MOVE
    INT --> SCHED
    INT --> MOVE
    INT --> CTRL
    MOVE --> REN
    PAGE -->|"visibilitychange / resize / pointermove / pointerup"| CTRL
    PAGE -->|"pointermove / pointerup / resize"| MOVE
    SCHED -->|"setTimeout transitions"| PAGE
    HOST --> PAGE
```

### 3.2 Runtime rendering and data flow

```mermaid
flowchart TD
    A["State change in BehaviourScheduler.setState(state)"] --> B["AnimationController.play(id)"]
    B --> C{"Registry lookup"}
    C -->|"cssClass present"| D["stageEl.classList.add(class)"]
    C -->|"onFrame present"| E["activeByChannel map"]
    E --> F["rAF loop (AnimationController._ensureRafLoop)"]
    F --> G["onFrame(dt, now, renderer)"]
    G --> H["renderer.setPose(poseName)"]
    H --> I["img.src = poses[poseName]\nrig[data-pose] = poseName"]
    D --> J["CSS rules animate\n.dc-sprite-img transforms / eyelid"]
    F --> K["MovementEngine subscriber → _onFrame(dt, now)"]
    K --> L["renderer.setPosition(x, y)\nstage.style.transform = translate3d(...)"]
    L --> M["Shadow DOM overlay rendered by browser"]
    B --> N["renderer.facing / CSS scaleX(-1) for left"]
```

### 3.3 Entry points

| Entry point | File | Trigger | Behavior |
|---|---|---|---|
| Extension content script | `src/content/content-script.js` (loaded via `manifest.json:20-30`) | Chrome injects at `document_idle` on every `http://*/*` and `https://*/*` top-level frame | Idempotent (`window.__dragonCompanionInitialized`), reads `dragonScale` from storage, constructs `SpriteDragonRenderer`, mounts Shadow DOM host on `document.documentElement`, constructs registry/controller/movement/scheduler/interaction, starts movement + idle autonomous behaviour, exposes `globalThis.DragonCompanion.instance` (not exposed to page world). |
| Preview app | `preview/index.html` + `preview/preview.js` | Developer serves repo root (`python -m http.server 8123`) and opens `/preview/` | Loads all core modules as classic scripts, constructs the same classes with relative paths (`basePath: '../'`), exposes debug UI: state buttons, animation channel buttons, renderer toggle (PNG sprite ↔ SVG), scale slider, reduced-motion simulation, theme toggle, page-click test, part list, 500 ms status log. |
| Alternative SVG renderer | `src/core/dragon-renderer.js` | Preview renderer toggle only | Fetches `dragon.svg` + CSS, injects parsed SVG into Shadow DOM, indexes 25 articulated IDs for CSS-driven SVG animation. Not used by extension content script despite being loaded in `manifest.json:23`. |
| Background/service worker | — | — | **None.** No `background` key, no service worker, no message passing, no toolbar action, no popup, no options page. |
| Build / package scripts | — | — | **None.** No `package.json`, bundler, linter, formatter, test runner, or CI config. Plain static JS. |

### 3.4 Module responsibilities, contracts, and interactions

| Module / file | Key exported symbol | Responsibility | Consumes | Produces / mutates |
|---|---|---|---|---|
| `src/storage/shared-storage.js` | `SharedStorage` | Async key/value wrapper over `chrome.storage.local` (callback API) when available, else `localStorage` with `dragonCompanion:` prefix | `chrome.storage.local`, `localStorage` | Stored `dragonScale`; no `remove`/`clear`. |
| `src/core/animation-registry.js` | `AnimationRegistry` | In-memory map of 10 animation definitions keyed by id; fields `id,label,channel,cssClass,targets,durationMs,loop,onFrame` | — | Definitions; exposes `register/get/has/unregister/listAnimations`. `targets` is metadata only — the controller never uses it to scope CSS. |
| `src/core/animation-controller.js` | `AnimationController` | One active animation per channel; applies CSS class to `renderer.stageEl`; schedules one-shot class removal timer; runs shared `requestAnimationFrame` loop; invokes `anim.onFrame` and `_frameSubscribers`; pauses on `document.hidden`, explicit pause, or `prefers-reduced-motion: reduce`; listens to `visibilitychange` and motion media query | Registry, renderer (`stageEl`, `setPose`) | Stage CSS classes (`dc-anim-*`, `dc-paused`, `dc-reduced-motion`), `_activeByChannel`, rAF loop. |
| `src/core/sprite-dragon-renderer.js` | `SpriteDragonRenderer` | Builds Shadow DOM host (`#dragon-companion-host`), stage, rig, `<img>`, eyelid `<div>`; fetches CSS text via `fetch`; preloads 18 pose images; swaps `img.src` per pose; mirrors rig via `setFacing`; positions via `translate3d`; manages responsive width CSS variable and resize listener; exposes `svgEl` alias = rig for `InteractionController` | `DEFAULT_POSES`, CSS URL, `chrome.runtime.getURL` | Shadow DOM; `poses`, `facing`, `x`, `y`, `stageEl`, `rigEl`, `imgEl`, `eyelidEl`, `svgEl`; `setPose`, `setFacing`, `setPosition`, `resetCornerPosition`, `setScale`, `updateResponsiveSize`, `getStageDimensions`, `getPart`, `getPartIds`, `destroy`. |
| `src/core/dragon-renderer.js` | `DragonRenderer` | Same structural role for SVG; fetches CSS + SVG in parallel, parses SVG via `DOMParser`, imports node, indexes 25 `ARTICULATED_IDS`, positions using inline `left/top` (not `translate3d`), no `setPose`/`setFacing` methods | `dragon.svg`, CSS | Shadow DOM SVG; `parts` Map; `getPart`, `getPartIds`, `setScale`, `setPosition`, `resetCornerPosition`, `destroy`. |
| `src/core/movement-engine.js` | `MovementEngine` | Subscribes to controller frame loop; computes viewport bounds from renderer stage dimensions; walks along ground line; flies toward x/y with sine glide bob; lands vertically to ground; clamps viewport on resize; drag position setter; facing updates; arrival callback | Renderer (`x`,`y`,`getStageDimensions`,`setPosition`,`setFacing`), controller frame subscription | `mode` (`idle|walk|fly|land|drag`), `x/y/targetX/targetY`, renderer transform via `_applyPosition`. |
| `src/core/interaction-controller.js` | `InteractionController` | Listens `pointerdown` on `renderer.svgEl` (rig), window `pointermove`/`pointerup`, `dblclick` on rig. Distinguishes click vs drag at 6 px; pointer capture; clamps drag; calls scheduler/controller | Renderer (`svgEl`), movementEngine, scheduler, animationController | Drag state; calls `movementEngine.startDrag/setDragPosition/land`, `scheduler.notifyDragStart/notifyDragEnd/notifyUserClick/triggerRoar`, `animationController.play`. |
| `src/core/behaviour-scheduler.js` | `BehaviourScheduler` | Owns state (`idle`, `walk`, `fly`, `sleep`, `roar`, `drag`), timer orchestration for autonomous transitions, blink/observe ambient timers, visibility handling, click/drag hooks | AnimationController, MovementEngine, `document` visibility | Calls `setState`, animation play/stop, movement walkTo/flyTo/land/stopMoving; timers. |
| `src/content/content-script.js` | (IIFE) | Composition root for extension | All above | `globalThis.DragonCompanion.instance` with `destroy()`. |
| `src/styles/dragon.css` | — | Shadow-DOM scoped styles: `:host` fixed overlay, stage layout/positioning, sprite rig/eyelid, CSS keyframes for sprite transforms and SVG articulated IDs, paused/reduced-motion rules | — | Applied as inline `<style>` inside shadow root. |
| `src/assets/dragon.svg` | — | Layered vector dragon (viewBox 320×260, 38 IDs incl. 9 gradients, 25 articulated parts) | — | Loaded into shadow DOM by `DragonRenderer` (preview alt renderer only). |
| `src/assets/sprites/*.png`, `src/assets/sprites/walk/*.png` | — | Full-frame transparent PNG poses | — | Loaded via `chrome.runtime.getURL`/relative URLs into `<img>` or preloader `Image()`. |
| `manifest.json` | — | MV3 manifest | — | Permissions `storage`; content script injection; web accessible resources. |
| `preview/*` | — | Developer test harness | Core modules | UI controls + status + renderer toggle. |
| `icons/*.png` | — | Extension icons 16/48/128 | — | Manifest icons; minimal size (~0.8 KB total). |
| Docs (`README.md`, `CONTEXT.md`, `BATCH_1_AUDIT.md`, `SPRITE_SPEC.md`) | — | Product/architecture notes, prior audit, sprite brief/prompts | — | Several sections are stale relative to code (see §11, §13). |

### 3.5 Chrome extension architecture specifics

#### Manifest V3 configuration (`manifest.json`)

- `manifest_version: 3`, `name: "Dragon Companion"`, `version: "0.1.0"`, description present (`manifest.json:1-5`).
- **Permissions:** only `"storage"` (`manifest.json:6-8`). No `activeTab`, `tabs`, `scripting`, host permissions, or background.
- **Host match scope:** content script matches `http://*/*` and `https://*/*` only (`manifest.json:15-19`). Not injected on `file://`, `chrome://`, Chrome Web Store, PDF viewer, or other schemes.
- **Content scripts:** 9 classic JS files, ordered (storage → registry → SVG renderer → sprite renderer → controller → movement → interaction → scheduler → content script), `run_at: document_idle` (`manifest.json:20-32`), default `all_frames: false` (top frame only). No `css` array — CSS is fetched at runtime and injected into the shadow root instead.
- **Web accessible resources:** `src/assets/dragon.svg`, `src/assets/sprites/*.png`, `src/assets/sprites/walk/*.png`, `src/styles/dragon.css` exposed to all `http://*/*` and `https://*/*` pages (`manifest.json:34-47`). Needed for runtime `fetch`/`img` from content script; also makes the extension's resource URLs probeable by any web page.
- **Icons:** 16/48/128 PNG present and referenced (`manifest.json:9-13`; files 117 B / 245 B / 546 B — very small, plain placeholders).
- **Missing extension surfaces:** no `action` (toolbar icon/button), no `default_popup`, no `options_page`/`options_ui`, no `background.service_worker`, no `side_panel`, no `commands`/keyboard shortcut, no `content_security_policy`, no `minimum_chrome_version`. The extension is invisible to the user except for the dragon itself; there is no way to disable/config it from browser UI, and no "enable/disable" persistence.

#### Injection, rendering, Shadow DOM

- Content script constructs `SpriteDragonRenderer` with defaults: `hostId = 'dragon-companion-host'`, `mountParent = document.documentElement`, `cssUrl = chrome.runtime.getURL('src/styles/dragon.css')`, `basePath = ''`, `baseWidth = 220`, `scale` from `dragonScale` storage (default 1) (`sprite-dragon-renderer.js:33-45`, `content-script.js:13-18`).
- `mount()` returns `false` if an element with the host id already exists in the light DOM; otherwise fetches CSS text (`fetch(cssUrl)`), synchronously starts preloading all poses, creates `div#dragon-companion-host[data-dragon-companion][data-renderer=sprite]` with **open** Shadow DOM (`attachShadow({mode:'open'})`), appends `<style>` + `.dc-viewport-layer > .dc-dragon-stage > .dc-sprite-rig > img.dc-sprite-img + div.dc-sprite-eyelid` (`sprite-dragon-renderer.js:70-135`). The host is appended to `<html>` (document element).
- CSS (`dragon.css:3-10`): `:host { all: initial; position: fixed; inset: 0; z-index: 2147483640; pointer-events: none; display: block; }`; `.dc-viewport-layer` fixed full-viewport `pointer-events:none; overflow:hidden`; `.dc-dragon-stage` absolute, `pointer-events:none`, `transform-origin: bottom center`, `will-change: transform`; `.dc-sprite-rig` `pointer-events:auto; cursor:grab; transform-origin: bottom center; will-change: transform`; `.dc-sprite-img` `pointer-events:none; display:block; width:100%; image-rendering: pixelated; image-rendering: crisp-edges; filter: drop-shadow(0 6px 12px rgba(0,0,0,.3))`; eyelid absolute overlay.
- Because the stage is fixed-positioned child of a fixed host, it is viewport-anchored and stays in place on page scroll (does not scroll with content). It does not use `position: sticky` or page coordinates. Page scroll is not observed at all.
- **Lifecycle/navigation:** Standard content script lifetime per page load. Full page navigations reload the extension and recreate everything (position resets to default corner unless movement has occurred; no position persistence). SPA/history navigations do not reload the content script; the overlay persists. Overlay is attached to `<html>`; if a site replaces `document.documentElement` (rare) the host would detach. In fullscreen (element fullscreen APIs) a fixed host outside the fullscreen element would typically not be visible — **POTENTIAL/UNKNOWN** (not tested). `destroy()` exists on renderer and controllers but is never called by the extension (no teardown needed on page unload; `instance.destroy()` is exposed for the preview).
- **CSS fetch and CSP:** CSS is fetched from `chrome-extension://...` inside the content script and injected as inline `<style>`. On pages with strict CSP, whether this runtime fetch succeeds has not been tested in real Chrome (**POTENTIAL/UNKNOWN**; content-script fetches of extension resources are generally allowed but page CSP policies vary; there is no fallback and failure only logs `[DragonCompanion] Initialization failed`). Loading CSS via `<link>`/constructable stylesheet could be considered later.
- **Isolation:** content script uses isolated world and IIFE globals on its own `globalThis`, so no collision with page scripts. The shadow root is `open`, so page JS can still inspect/modify `#dragon-companion-host.shadowRoot` and the host attribute `data-dragon-companion` is visible in the page DOM (extension detectability/privacy consideration, low severity for a companion).
- **Storage:** `SharedStorage` calls `chrome.storage.local.get`/`set` with callback style; falls back to `localStorage`. In the extension, only `dragonScale` is *read* once at init (`content-script.js:14`); nothing in the extension *writes* it (no UI). The preview writes `dragonScale` to `localStorage` on slider input but never reads saved scale at boot (always starts 1.2). No position, enabled/disabled, theme, or state persistence exists.

#### Browser compatibility considerations

- Uses ES2017+ syntax (`async/await`, object spread, optional chaining `?.` at `animation-controller.js:95`), `fetch`, Shadow DOM v1, Pointer Events, `matchMedia.addEventListener`, CSS `inset`, `translate3d`. Target is modern Chrome/Chromium; no polyfills or transpilation; `minimum_chrome_version` not declared. Chrome-specific `chrome.storage` guarded by feature detection. Would not run in Firefox as-is (MV3 `browser.*`/permissions differences), and no other browsers are claimed.
- `image-rendering: pixelated` + `crisp-edges` both present (second overrides in supporting browsers; Chrome uses `pixelated`). Sprites are high-colour-count illustrations, so the pixelated downscale choice is questionable (see §11).

### 3.6 Rendering architecture (dragon rendering)

- **Primary approach:** Full-frame raster 2D sprites (PNG) displayed via a single `<img>` in Shadow DOM. There is no `<canvas>`, WebGL, SVG, or DOM-part rig in the active renderer (the SVG rig exists only as an alt preview renderer).
- **Body parts:** Not individually represented in sprite mode. The only separately represented part is the `div#dragon-sprite-eyelid` overlay; everything else (head, jaw, wings, legs, tail, spikes) is baked into each full-frame pose image. `renderer.getPartIds()` returns only `['dragon-sprite-rig','dragon-sprite-img','dragon-sprite-eyelid']` (`sprite-dragon-renderer.js:192-194`).
- **Asset loading:** CSS is fetched as text; 18 pose images are preloaded by creating `new Image()` for every URL before mounting (`_preloadPoses`, lines 130-135). Pose swaps set `imgEl.src` to the cached extension URL. No sprite atlas, no `decode()` await, no `createImageBitmap`, no error handling for a failed image load.
- **Positioning:** `stageEl` is absolute, initially CSS bottom/right 16/24 px, then `updateResponsiveSize()` sets `--dc-width: round(220 * responsiveFactor * scale)px` (responsiveFactor 0.72 if viewport <640, 0.88 if <1024, else 1). `resetCornerPosition()` reads `stageEl.getBoundingClientRect()` and calls `setPosition(vw - width - 24, vh - height - 16)`, which sets inline `left:0; top:0; right:auto; bottom:auto; transform: translate3d(x,y,0)`. `MovementEngine` thereafter owns x/y and calls `renderer.setPosition()` each frame. Height is intrinsic (`width * 280/360`).
- **Scrolling/resizing:** Scrolling does nothing to the fixed overlay. Window `resize` has two listeners: renderer updates `--dc-width`; movement engine clamps x/y into new bounds (`movement-engine.js:26-28,109-118`, `sprite-dragon-renderer.js:125-126`). Resize does **not** re-run corner positioning or adjust scale state beyond width variable; `setScale` changes width but only later resize/movement clamps position, so increasing scale can momentarily push the sprite partly offscreen until movement/resize (**CONFIRMED** by code; low). Bounds are computed from stage box (entire 360×280 canvas mapped to stage), not visible art bbox, so transparent canvas margin is included in ground line/edges (stage includes transparent padding: at idle the art occupies x 20–339, y 45–268; bottom 12 px of canvas is empty below the sprite baseline).
- **Facing:** `setFacing('left')` toggles `.dc-facing-left` → `transform: scaleX(-1)` on the rig (`dragon.css:60-62`). This mirrors everything including baked shadow and lighting.
- **Avoiding page interference:** host/layer/stage `pointer-events:none`, rig `pointer-events:auto`; `img` `draggable=false`, `user-select:none`. For SVG alt renderer, only `#dragon-svg` has `pointer-events:auto`. **But in sprite mode the rig is the whole rectangular image box (232×180 px in the preview at 1.2×, 220×171 px at scale 1), so transparent corners still intercept pointer events** — observed with `elementFromPoint` (§11). No iframe; no CSS leaking out of shadow root (`all: initial` on host).
- **Alternative SVG renderer details:** `dragon.svg` is a single artistic vector composed of layered paths/gradients with named `<g>` groups (`dragon-torso`, `dragon-neck-head`, `dragon-head`, `dragon-jaw-lower`, `dragon-tail-base/mid/tip`, wings front/back, four legs, eyelid, etc.). CSS transform origins are defined in `dragon.css:187-247` matching the 320×260 viewBox. It is an articulated *vector puppet*, but its animation support is separate from the sprite renderer (see §4/§7).

### 3.7 Animation architecture

**Concept:** A registry lists animation definitions; each has a `channel`. The controller allows one active animation per channel, so concurrent channels (e.g., `breathing` + `eyes` + `head`) can coexist. CSS-class animations are driven entirely by CSS keyframes on stage descendant selectors; procedural animations run `onFrame(dt, now, renderer)` inside a single shared rAF loop. There is no explicit state machine inside the controller (the scheduler calls `play`/`stopChannel`).

**Channels in use:** `breathing`, `eyes`, `tail`, `wings`, `head`, `locomotion`, `action` (7 channels; `default` fallback exists in registry entry normalization but unused).

**Controller behavior (`animation-controller.js`):**

- `play(id)`: lookup; `stopChannel(anim.channel)` (removes previous class, clears its one-shot timer, resets pose idle if a locomotion/action channel is being stopped and no locomotion/action remains); if `anim.cssClass` add to `stageEl` (for non-loop, remove + force reflow first to replay); store active; if non-loop and `durationMs` set a `setTimeout(durationMs+30)` that calls `stopChannel` if still active; call `_ensureRafLoop()`; return bool (`53-90`).
- `stopChannel(channel)` (`101-127`): clear timer; remove CSS class from stage; delete active; if channel was `locomotion` or `action` and no locomotion/action remains and renderer has `setPose`, call `renderer.setPose('idle')`.
- `_ensureRafLoop()` (`175-202`): no-op if already running or paused/hidden/reduced-motion. Otherwise schedules rAF loop computing `dt = min(0.1, (now-last)/1000)`; for each active animation calls `onFrame(dt, now, renderer)`; then each frame subscriber; reschedules. Pauses itself if state becomes paused/hidden/reduced in-loop.
- `subscribeFrame(fn)` returns unsubscribe; used by MovementEngine.
- `_syncPlaybackState()` toggles `dc-paused` (if explicit pause or hidden) and `dc-reduced-motion` on stage; stops or starts rAF accordingly (`157-173`). Called from constructor, `visibilitychange`, media query change, `pause/resume`, `setReducedMotionOverride`.
- `destroy()` stops loop, stops all channels, clears subscribers, removes visibility/media listeners (`211-219`).
- One-shot timing is based on `durationMs` timer, not CSS `animationend`; CSS class removed after duration+30 ms.

**Frame scheduling / timing:**

- `walk-cycle` onFrame uses **absolute timestamp** `now / 90` modulo 12 to pick frame; `fly-cycle` uses `now / 150` modulo 4 (`animation-registry.js:127-131,142-147`). Starting an animation mid-phase picks an arbitrary frame based on page uptime, not frame 0 (runtime test started walking on `walk_06`). There is no per-animation elapsed clock, pause offset, or frame interpolation.
- CSS animations are real-time and independent of the rAF loop; they run even if the controller rAF stops (unless CSS paused classes / reduced media query apply). During `pause()`, `dc-paused * { animation-play-state: paused !important; }` freezes CSS.
- `sleep-rest` and `fire-roar` `onFrame` call `setPose` every frame, though `setPose` early-returns unless pose name changed (`sprite-dragon-renderer.js:145-153`).
- MovementEngine receives the same rAF dt (capped at 0.1 s) and moves via px/sec speeds: walk 68 px/s, fly 165 px/s, land 140 px/s (`movement-engine.js:21-23`).

**Interaction between animation and movement:** Decoupled via scheduler: scheduler sets both an animation (`walk-cycle`/`fly-cycle`/`sleep-rest`/`fire-roar`) and a movement command (`walkTo`/`flyTo`/`land`/`stopMoving`). Movement arrival invokes a callback that advances scheduler state. Walk frame rate is constant 90 ms regardless of direction or speed; no foot-planting/stride sync. Facing is updated by MovementEngine based on target delta (`_updateFacing` with threshold >2 px), flipping the mirrored rig. Flight pose loop continues during `land` movement; on arrival controller resets pose to idle.

### 3.8 Event and data flow summary

| Trigger | Flow |
|---|---|
| Page load (`document_idle`) | content script → storage read → renderer mount (fetch CSS, preload 18 PNGs, create shadow DOM, corner position) → registry/controller/movement/scheduler/interaction construction → `movement.start()` (subscribes frame, syncs x/y) → `interaction.attach()` → `scheduler.startIdle(true)` → play `idle-breathe`, `tail-sway`, `wing-idle`; schedule blink/observe/transition timers. |
| Autonomous timer (7.5–14 s in idle) | scheduler roll → `walk`/`fly`/`sleep`/`roar` state → `setState` stops/starts channels, issues movement command; arrival callbacks or state timers return to `idle`. |
| `visibilitychange` | controller pauses/résumes rAF + `dc-paused`; scheduler clears all timers on hidden, and on visible only reschedules blink/observe + transition **if state is idle** (bug for sleep/roar). |
| `resize` | renderer updates `--dc-width`; movement clamps x/y to new bounds and re-applies position. |
| `pointerdown` on rig (left button) | interaction records drag start, offset, pointer capture, no visual immediate action. |
| `pointermove` >6 px | movement enters `drag`, scheduler state `drag` (clear timers, stop action, play `fly-cycle`); each move clamps and repositions stage. |
| `pointerup` after drag | scheduler sets state `fly`, movement `land()` to ground, callback → idle. |
| `pointerup` without move (click) | scheduler `notifyUserClick`: if sleeping → `setState('idle')`; else play `eye-blink` + `head-observe` (no effect while walking due CSS order; no effect during non-idle for blink). |
| `dblclick` on rig | scheduler `triggerRoar()`: `setState('roar')` → stop movement, stop locomotion, play `fire-roar`; 1650 ms timer → idle. Browser also fires two click cycles first (`pointerup` twice). |
| Reduced motion media change / preview override | controller toggles `dc-reduced-motion`, stops rAF; CSS media query kills all animations; movement freezes (no landing callbacks). |
| `document.hidden` while animation running | rAF stops; CSS paused via `dc-paused`; scheduler clears timers. |

### 3.9 Build / test / tooling

- No `package.json`, no lockfile, no `node_modules`, no bundler, no TypeScript, no lint/format config, no tests, no CI. Everything is static files loaded directly by Chrome or a static file server.
- Only verification tooling evidenced in repo: `BATCH_1_AUDIT.md` cites `node --check` on JS modules, SVG XML parse, JSON validation, preview console/network checks, and a `python -m http.server` preview workflow. No automated test suite exists.
- During this audit: `node --check` on all 9 JS files → 9/9 OK; `manifest.json` parsed as valid JSON, all manifest-referenced files exist; `dragon.svg` parsed as XML, 38 IDs with 0 duplicates; all 18 `DEFAULT_POSES` PNG paths exist; preview booted in Chromium with **0 console errors** (see §16 test log).

---

## 4. Directory and File Inventory

```
chromedragon/
├── .git/
├── BATCH_1_AUDIT.md              8.2 KB  Prior audit of Batch 1 (SVG era); partly stale (describes emerald eye, Batches out of date)
├── CONTEXT.md                    3.1 KB  Vision, evolution, capabilities, branch notes, Batch 3+ roadmap
├── README.md                     4.3 KB  Current feature list, architecture table, animation registry table, testing steps
├── SPRITE_SPEC.md                5.2 KB  Master sprite design/continuity spec + planned animation frame plan + prompt template
├── manifest.json                 1.2 KB  MV3 manifest
├── icons/
│   ├── icon16.png                0.1 KB  Manifest icon 16×16
│   ├── icon48.png                0.2 KB  Manifest icon 48×48
│   └── icon128.png               0.5 KB  Manifest icon 128×128
├── preview/
│   ├── index.html                4.4 KB  Preview/inspector page with controls + simulated host page
│   ├── preview.css               2.8 KB  Preview UI styling (dark/light themes)
│   └── preview.js                7.4 KB  Preview controller wiring, renderer toggle, status loop
└── src/
    ├── assets/
    │   ├── dragon.svg           14.0 KB  Alternative articulated SVG dragon (320×260, 38 IDs)
    │   └── sprites/
    │       ├── tairn_idle.png   88.8 KB  Active idle pose (360×280)
    │       ├── tairn_sleep.png  92.0 KB  Active sleep pose (360×280)
    │       ├── tairn_roar.png  100.5 KB  Active roar pose + fire breath (360×280)
    │       ├── tairn_fly_up.png 71.9 KB  Active fly pose (360×280)
    │       ├── tairn_fly_mid.png 47.4 KB Active fly pose (360×280)
    │       ├── tairn_fly_down.png 68.2 KB Active fly pose (360×280)
    │       ├── tairn_walk.png   75.1 KB  ORPHANED legacy walk pose (not referenced by code; README still mentions it)
    │       ├── tairn_walk_2.png 74.9 KB  ORPHANED legacy walk pose (not referenced by code; README still mentions it)
    │       └── walk/
    │           └── tairn_walk_00.png … tairn_walk_11.png  12 active walk frames (360×280; 44.1–46.3 KB each)
    ├── content/
    │   └── content-script.js     2.0 KB  Extension composition root
    ├── core/
    │   ├── animation-controller.js 6.4 KB  Channel manager + rAF + visibility/reduced-motion
    │   ├── animation-registry.js   5.4 KB  10 built-in animation definitions
    │   ├── behaviour-scheduler.js  8.6 KB  Autonomous/ambient state machine
    │   ├── dragon-renderer.js      5.4 KB  Alternative SVG Shadow DOM renderer
    │   ├── interaction-controller.js 4.2 KB Click/double-click/drag handling
    │   ├── movement-engine.js      5.6 KB  Walk/fly/land/drag movement
    │   └── sprite-dragon-renderer.js 7.7 KB Primary PNG sprite Shadow DOM renderer
    ├── storage/
    │   └── shared-storage.js     1.5 KB  chrome.storage.local / localStorage wrapper
    └── styles/
        └── dragon.css            8.5 KB  Shadow DOM styles for sprite + SVG rigs
```

**Total project payload excluding `.git`:** ~1,268 KB (~1.24 MB). Sprites alone ~1,161 KB. No audio/fonts/video files. No `package.json`, tsconfig, tests, or build scripts.

### 4.1 Important file purposes (expanded)

- **`src/content/content-script.js`** — Only production entry point. Handles idempotent init, storage read, renderer creation and class wiring, exposes `instance` for debugging/teardown (`destroy()`), logs init failure, schedules init on DOMContentLoaded if document loading.
- **`src/core/sprite-dragon-renderer.js`** — Primary renderer; contains pose map (18 entries), shadow DOM creation, pose/facing/position/scale APIs, preloading, resize handling, destroy.
- **`src/core/dragon-renderer.js`** — SVG renderer alternative for preview comparison; fetches SVG/CSS, parses and imports inline SVG, indexes articulated IDs. No pose/facing support.
- **`src/core/animation-registry.js`** — All animation definitions inline (CSS classes, durations, loop flags, onFrame callbacks for pose sequencing).
- **`src/core/animation-controller.js`** — Reusable animation channel playback and shared rAF; visibility and reduced-motion handling.
- **`src/core/behaviour-scheduler.js`** — All state logic: idle/walk/fly/sleep/roar/drag; autonomous probabilities; ambient blink/observe timers; click/drag hooks; visibility timer handling.
- **`src/core/movement-engine.js`** — Position interpolation and bounds for walking, flying, landing, drag; resize clamping; facing updates.
- **`src/core/interaction-controller.js`** — Pointer events, drag threshold, pointer capture, dual click/dblclick semantics.
- **`src/storage/shared-storage.js`** — Storage abstraction only used for `dragonScale`.
- **`src/styles/dragon.css`** — Both sprite-mode and legacy SVG-mode animation keyframes live in one file; many selectors only match SVG IDs.
- **`preview/index.html` / `preview.js` / `preview.css`** — Local harness exposing scheduler states, individual animation channel buttons, renderer toggle, scale/reduced-motion/theme/click-pass tests, part inspector.
- **`SPRITE_SPEC.md`** — Documents intended 64-bit dark-fantasy pixel-art style, colour/anatomy lock, `360×280` recommended cell, ground baseline ~95%, and a planned animation frame plan (idle 4+blink, walk 6, takeoff/land 4, fly 6, sleep 3, roar 5, perch 3) plus master prompt template. This plan does not match implemented assets/frames (see §6, §7).
- **`BATCH_1_AUDIT.md`** — Historical audit of Batch 1; useful history but outdated (refers to emerald SVG eye that was later replaced with amber; lists PENDING interactive Chrome check still unresolved).

---

## 5. Character Design Audit

### 5.1 Method and evidence

- Native-resolution visual inspection of all 8 root sprites and walk-frame samples/contact sheet (viewed directly as PNG and composited onto dark `#0f1218` and light `#f3f4f6` backgrounds, plus zoomed crops of idle head and walk legs). **OBSERVED**.
- Pixel measurements via Pillow: bounding boxes, opaque coverage, RGB colour counts, amber/green pixel detection, semi-transparent fraction, edge-touching pixels, light-grey matte pixel counts. **CONFIRMED**.
- Rendered preview screenshots at stage 232×180.4 px (scale 1.2×, viewport 897×670) in idle (dark + light), walk, sleep, roar states. **OBSERVED**.
- `dragon.svg` code/visual composition inspected; `BATCH_1_AUDIT.md` ratings reviewed but not assumed accurate. The SVG alt is not the active sprite character; it occupies the same "Tairn" theme but is much simpler stylised vector art.

### 5.2 Evaluation against stated creative direction

Brief criteria vs current assets:

| # | Criterion (brief) | Current assets — finding | Classification | Problem type |
|---|---|---|---|---|
| 1 | Overall silhouette & recognisability | Strong, instantly recognisable as a winged dark dragon, but reads as a **fierce, heavily armed wyvern/dragon** with dominant wings and a spiked mace tail, not a compact, approachable companion. Silhouette is busy with spikes/scars/ornament; ~38% of the 360×280 canvas is opaque and wings/tail spread nearly the full canvas width (x 20–339). | OBSERVED / CONFIRMED | Artwork; direction mismatch |
| 2 | Head shape & proportions (slightly oversized expressive head) | Head is **small relative to body/wings**, angular and heavily browed; classic "fierce dragon" head, not oversized or expressive. At rendered 232 px width the head occupies roughly 40–50 px; at the brief's 100–130 px rendered height it shrinks proportionally to ~28–36 px wide. | OBSERVED | Artwork |
| 3 | Eye placement, shape, expression (expressive emerald-green) | **Amber/orange, not emerald.** No green-dominant pixels detected in any sprite (0 green pixels; idle has 2 amber pixels at x=310–313, y=116–118, average RGB ≈ (225,170,77); roar has 780 amber/fire pixels). Eye is tiny — ~4×3 px in source, ≈2.5×2 px at 232 px stage width — and fierce/slit-browed rather than expressive. Eye disappears entirely in `tairn_fly_mid.png` (0 bright amber pixels) and is baked closed in sleep. Blink eyelid overlay is misaligned (see #13/§11). | CONFIRMED / OBSERVED | Artwork + rendering |
| 4 | Horn design & symmetry (two backward-curving horns) | Not a clean pair of two swept-back horns: there is a cluster of horns/spikes (swept primary + far horn + **jagged cheek/jaw spike clusters**, crown spikes). Reads ornate/demonic rather than elegant two-horn silhouette. Roughly consistent across poses in spirit. | OBSERVED | Artwork |
| 5 | Neck & torso proportions (short flexible neck, compact torso) | Medium-long S-curved neck; torso is athletic/muscular with visible chest plates and haunch; body proportions are realistic dragon, not chibi/compact wyvern. Wings overwhelm compactness. | OBSERVED | Artwork |
| 6 | Wing structure & anatomy (large bat-like wings, visible fingers & membranes) | **Strong match**: two large bat wings with visible finger spars, membranes, veining, battle tears/notches, wrist thumb claw. However wing size is extreme relative to body, and pose/scale/shape of wings changes drastically between `fly_up` / `fly_mid` / `fly_down` and roar, breaking continuity for animation. | OBSERVED / CONFIRMED | Artwork (match) + asset consistency |
| 7 | Leg positioning & proportions (four clawed legs) | Four legs present and readable in idle/walk/roar; front legs are somewhat columnar in idle; in walk crop some leg/body edges show matte/blue-grey fringe artifacts and the shadow/ground relationship is inconsistent; `fly_up` has legs dangling, `fly_mid` shows limbs tucked/extended differently, `fly_down` body horizontal. | OBSERVED | Artwork + asset prep |
| 8 | Claw design | Pointed dark talons visible on feet; readable at full resolution; at small rendered size merge into dark base/shadow. Good concept, modest definition. | OBSERVED | Artwork |
| 9 | Tail shape & articulation (long, tapered, articulated) | Long tail but **not tapered**: thick muscular tail ending in a **heavy spiked mace (Morningstartail)**. Tail is baked into each frame; **no articulated tail movement in active sprite mode** (idle `tail-sway` CSS targets SVG IDs only; whole-image transforms don't articulate tail). Tail length nearly spans canvas (x≈20–130 region). | OBSERVED / CONFIRMED | Artwork (direction mismatch) + animation implementation |
| 10 | Dorsal spikes (small) | Large jagged spikes run down neck, back and tail in `dragon.svg`; raster sprites show heavy ridged/spiky dorsal silhouette, not "small dorsal spikes". Adds visual noise at small sizes. | OBSERVED | Artwork |
| 11 | Colour consistency | Obsidian/charcoal palette consistent across poses (dominant #14171f–#353d4f family with slate highlights); warm amber eye/fire accents. But **no emerald** anywhere; and **light-grey matte residue** (background keying artifact) adds polluted light pixels on edges and avoids clean dark outline. | CONFIRMED / OBSERVED | Artwork (palette match for charcoal) + asset prep (halo, wrong eye) |
| 12 | Highlights, shadows, depth | Rich painterly shading and scale texture at full resolution (good depth in idle/roar). **Broken against dark pages**: baked ground shadow is **opaque light grey** (idle: 2,228 light-grey opaque pixels ≈5.8% of opaque pixels, ~1,981 in the bottom 30 rows; sample RGB (208,211,216) ≈ original `#e5e7eb` background), rendered as a light horizontal streak under the feet on `#0f1218`; a pale rim halo outlines parts of the silhouette. Airborne `fly_up`/`fly_down` also contain a light-grey strip near y≈248, visually grounding a flying pose. On light pages the sprite reads cleanly. | CONFIRMED / OBSERVED | Asset prep (background removal/matte/shadow baking) |
| 13 | Readability at ~100–130 px rendered height | Current default stage is 220 px wide → 171 px tall (preview 232×180); the brief target 100–130 px height means width ~129–167 px. At 180 px height preview the dragon is recognisable but face/eye detail is already tiny; at 100–130 px height the eye becomes ~1–2 px, scales/spikes/scars collapse into dark texture, and silhouette remains readable mainly by wings+tail mace. Dedicated 100–130 px screenshot not captured; estimate is from pixel geometry (**CONFIRMED** scale arithmetic) plus observation at 180 px (**OBSERVED**). | OBSERVED / CONFIRMED (estimate) | Rendering scale + artwork detail density |
| 14 | Appearance on light vs dark pages | Light page: strong readable dark silhouette, subtle grey shadow, eye visible as orange dot. Dark page: body charcoal (#14171f–#222734) is close to typical dark backgrounds (#0f1218) giving low figure–ground separation; the light-grey baked shadow becomes a glaring stripe and edge halo turns the sprite into a visible cutout. Directly **OBSERVED** in idle-dark and idle-light preview screenshots. | OBSERVED | Artwork/matte + rendering |
| 15 | Consistency between poses/animation frames | Poor. Measured content bounding boxes (source px, 360×280 canvas): idle 319×223 (bottom y=268, centre x=179.5); walk frames width 325–336, height 235–247, bottom y=259–268, centre x=179.5–184.5 (~7% taller than idle); `fly_up` 320×216 (y 32–248); `fly_mid` 320×107 (y 86–193 — **110 px shorter**, bottom 55 px higher); `fly_down` 320×217 (y 31–248); sleep 300×229 (bottom 268); roar 322×268 (top clipped at y=0, 10 opaque pixels on top row). Body orientation/pose style differs strongly between fly frames (upright wings-up vs flat glide vs diving). | CONFIRMED | Asset generation/normalization |

### 5.3 Specific visual weaknesses (issue → where → why it matters → category)

1. **Wrong eye colour and tiny eye size.** All sprites; amber/orange ~4×3 px in 360×280; zero emerald. Fails the brief's key identity cue and expressiveness at small sizes. → *Artwork* (palette/design), compounded by rendering scale.
2. **Blink overlay does not cover the eye.** `dragon.css:78-90` positions eyelid at left 83.7% (source x≈301–311), top 43.5% (source y≈121.8–127), while the idle eye sits at source x 310–313, y 116–118. Computed rendered rects at 1.2×: eyelid x 684.2–690.6, y 554.5–557.8; eye ≈ x 689.8–691.7, y 550.7–551.9 → overlap only a sliver horizontally and none vertically. Paused mid-blink screenshot showed no visible eye closure (dark blob at best hidden in neck). Additionally eyelid is a flat `#1b1f27` rounded rectangle, and it is a sibling of the breathing/scaling `<img>`, so it drifts relative to the eye when breathing or observing; hidden for all non-idle poses. → *Rendering/asset alignment* (config values, not art directly).
3. **Opaque light-grey matte/shadow contamination.** Idle/walk/sleep/roar and airborne frames contain light-grey opaque pixels from the original light-grey background/shadow (idle 2,228; walk_00 3,098 ≈7.3% of opaque; roar 933; fly_down 456). Alpha is strictly binary (0% semi-transparent) in all sprites except roar (3.0% semi-transparent pixels around fire). On dark pages this manifests as a light streak under the feet and pale edge halo; it also bedevils clean silhouette extraction/shadow. → *Asset preparation/background removal*.
4. **Inconsistent registration and scale across poses.** Walk cycle frames drift 9 px vertically and up to 14 px in width; `fly_mid` collapses to 107 px height and sits 55 px higher at bottom; walk is ~7% taller than idle; roar touches/exceeds top edge (clipped). Since the stage is fixed at top-left of the 360×280 frame, every pose change moves the visual anchor — producing teleport-and-resize pops. → *Asset normalization + asset generation consistency + renderer lacks pivot/baseline/scale metadata*.
5. **Pose-by-pose generation shows different character interpretations.** Fly mid body is elongated and horizontal, fly up/down differ in limb arrangement and wing structure, walk frames are from a separate "user sprite sheet" with a different scale than root poses; sleep/roar are single illustrations with unique crop/composition. The set does not behave like one model/rig rendered consistently. → *Asset pipeline*.
6. **Fierce/spiky silhouette conflicts with "approachable, intelligent, expressive".** Heavy brow, fangs, jagged cheek/horn clusters, battle-notched wings, mace tail, dark high-contrast palette all read as menacing/edgy rather than friendly. Tail ends in heavy mace rather than tapered; dorsal spikes are large. → *Artwork/direction*.
7. **Head too small / neck too long for the "slightly oversized expressive head, short neck, compact wyvern" brief.** → *Artwork proportions*.
8. **Pixel-art rendering directive conflicts with asset nature.** 2,000–6,700 unique RGB colours per sprite, painterly anti-aliased-looking raster art, yet CSS requests `image-rendering: pixelated` and downscales 360 px → 232 px (non-integer 0.644×), producing uneven pixel dropping rather than crisp retro pixels. The spec claims "crisp 64-bit pixel art ... zero blurry anti-aliasing" but delivered files are high-colour illustrated rasters with hard alpha. → *Asset style/rendering mismatch*.
9. **Baked extraneous shadow and lighting copied into pose art** (light-grey streak on ground and under fly frames); dragging/mirroring moves the baked shadow with the sprite, and it cannot be separated from the character. → *Asset prep*.
10. **No visual facial/behavioural states beyond sleep/roar** (no alert, curious, happy, blink frames, eye direction, mouth states). Expression is almost entirely absent; `head-observe` in sprite mode rotates the entire sprite ±1.8°, including feet and shadow. → *Artwork + animation implementation*.
11. **Small-size legibility**: at 100–130 px height, the 38% coverage dark mass with thin 1–2 px highlights loses scale/wing-finger/claw readability; the strongest readable cues are wings, mace tail barbs and orange eye dot; body detail turns to noise. → *Artwork detail density + target scale*.
12. **Roar asset top clipping**: `tairn_roar.png` has 10 opaque pixels on row y=0 (source top edge); the raised wing tip touches/is cut by the canvas boundary. Rendered roar has noticeably different silhouette/scale versus idle. → *Asset framing*.

> Per the brief, no redesign is proposed here; this is a gap analysis against the stated direction and a diagnosis of asset/render causes.

---

## 6. Existing Assets and Resource Inventory

### 6.1 Character sprites (all PNG, RGBA 8-bit, 360×280 px, hard alpha except roar)

All paths relative to `src/assets/sprites/`. "Active" = referenced from `DEFAULT_POSES` in `src/core/sprite-dragon-renderer.js:6-25` and used at runtime.

| File | Size | Bbox (x0,y0,x1,y1) | Content W×H | Bottom y | Centre x | Unique RGB | Semi-transparent | Active / intended use |
|---|---|---|---|---|---|---|---|---|
| `tairn_idle.png` | 88.8 KB | (20,45,339,268) | 319×223 | 268 | 179.5 | 3,365 | 0.0% | **Active** — 'idle' pose; eyelid overlay target; landing/idle default |
| `tairn_fly_up.png` | 71.9 KB | (20,32,340,248) | 320×216 | 248 | 180.0 | 3,278 | 0.0% | **Active** — fly-cycle step 1 (wings up) |
| `tairn_fly_mid.png` | 47.4 KB | (20,86,340,193) | 320×107 | 193 | 180.0 | 3,578 | 0.0% | **Active** — fly-cycle steps 2 & 4 (glide, repeated) |
| `tairn_fly_down.png` | 68.2 KB | (20,31,340,248) | 320×217 | 248 | 180.0 | 4,192 | 0.0% | **Active** — fly-cycle step 3 (wings down/dive) |
| `tairn_sleep.png` | 92.0 KB | (30,39,330,268) | 300×229 | 268 | 180.0 | 3,302 | 0.0% | **Active** — 'sleep' pose (curled) |
| `tairn_roar.png` | 100.5 KB | (16,0,338,268) | 322×268 | 268 | 177.0 | 6,740 | 3.0% | **Active** — 'roar' pose with fire breath; **touches y=0 (top-clipped)** |
| `tairn_walk.png` | 75.1 KB | (20,82,340,268) | 320×186 | 268 | 180.0 | 3,174 | 0.0% | **Unused legacy** — earlier single walk pose; only mentioned in README |
| `tairn_walk_2.png` | 74.9 KB | (20,69,340,268) | 320×199 | 268 | 180.0 | 2,988 | 0.0% | **Unused legacy** — earlier second walk pose; only mentioned in README |
| `walk/tairn_walk_00.png` | 45.1 KB | (22,23,347,262) | 325×239 | 262 | 184.5 | 2,186 | 0.0% | **Active** — walk frame 00 |
| `walk/tairn_walk_01.png` | 45.8 KB | (12,26,348,265) | 336×239 | 265 | 180.0 | 2,051 | 0.0% | **Active** — walk frame 01 |
| `walk/tairn_walk_02.png` | 46.3 KB | (12,26,347,267) | 335×241 | 267 | 179.5 | 2,154 | 0.0% | **Active** — walk frame 02 |
| `walk/tairn_walk_03.png` | 45.1 KB | (12,23,347,262) | 335×239 | 262 | 179.5 | 2,029 | 0.0% | **Active** — walk frame 03 |
| `walk/tairn_walk_04.png` | 44.4 KB | (12,17,347,264) | 335×247 | 264 | 179.5 | 2,076 | 0.0% | **Active** — walk frame 04 |
| `walk/tairn_walk_05.png` | 44.1 KB | (19,24,347,259) | 328×235 | 259 | 183.0 | 2,121 | 0.0% | **Active** — walk frame 05 |
| `walk/tairn_walk_06.png` | 45.3 KB | (19,24,348,262) | 329×238 | 262 | 183.5 | 2,108 | 0.0% | **Active** — walk frame 06 |
| `walk/tairn_walk_07.png` | 45.8 KB | (12,26,347,265) | 335×239 | 265 | 179.5 | 2,073 | 0.0% | **Active** — walk frame 07 |
| `walk/tairn_walk_08.png` | 46.3 KB | (12,27,348,268) | 336×241 | 268 | 180.0 | 2,043 | 0.0% | **Active** — walk frame 08 |
| `walk/tairn_walk_09.png` | 45.4 KB | (12,26,347,265) | 335×239 | 265 | 179.5 | 2,053 | 0.0% | **Active** — walk frame 09 |
| `walk/tairn_walk_10.png` | 44.2 KB | (12,17,347,262) | 335×245 | 262 | 179.5 | 1,979 | 0.0% | **Active** — walk frame 10 |
| `walk/tairn_walk_11.png` | 44.5 KB | (12,24,347,261) | 329×237 | 261 | 182.5 | 1,988 | 0.0% | **Active** — walk frame 11 |

Additional sprite stats: total 20 PNGs = 1,161.2 KB (~1.13 MB); opaque pixel coverage range ≈17.8%–43.9% of canvas; edge-touching pixels: only `tairn_roar.png` top row (10 pixels at y=0) touches a canvas edge; no other sprite touches any edge. All sprites have 0 semi-transparent pixels except `tairn_roar.png` (3.0%). Shadows under ground poses are opaque light grey, not translucent. Only amber pixels near eye: idle 2, walk_00 4, walk mid frame maybe 3, fly_up 3, fly_down 1, fly_mid 0, sleep 0 (closed), roar 780 (fire + eye). Green-dominant pixels: 0 in every sprite. Mat board / provenance: no source AI prompts/sheets stored in repo except `SPRITE_SPEC.md`; walk frames described in commit as sliced from a user-provided sprite sheet (not preserved in repo); `SPRITE_SPEC.md` references an external artifact image `tairn_pixel_concept_1798183239970.jpg` that is **not** in the repository.

### 6.2 Vector / alternative artwork

| File | Format | Dimensions | Size | IDs | Active? | Notes |
|---|---|---|---|---|---|---|
| `src/assets/dragon.svg` | SVG (XML, 9 gradient defs + layered groups) | viewBox `0 0 320 260`, explicit width/height 320×260 | 14,289 B | 38 total, 0 duplicate; 25 in `ARTICULATED_IDS` | Preview alt renderer only; not used by extension content script; listed in `web_accessible_resources` and `manifest.json` JS list (`dragon-renderer.js` loaded on all pages but unused) | Stylised dark-fantasy Tairn (amber-gold `#f59e0b` eye, Morningstartail mace, battle-notched wing, chest plates, curved talons); far simpler/cleaner than PNG sprites; eye colour changed from original emerald (`grad-eye-emerald`) to amber in commit c736eff. Has fallback drop-shadow via CSS filter. |

### 6.3 Icons, preview, docs, other resources

| Resource | Format | Size / Dimensions | Intended use | Active? |
|---|---|---|---|---|
| `icons/icon16.png`, `icon48.png`, `icon128.png` | PNG | 16×16 (117 B), 48×48 (245 B), 128×128 (546 B) | Extension manifest icons | Yes (very small placeholder-style files) |
| `preview/index.html`, `preview.css`, `preview.js` | HTML/CSS/JS | 4.4 KB / 2.8 KB / 7.4 KB | Developer preview & inspector | Yes (dev only; not shipped functionality) |
| `manifest.json` | JSON | 1.2 KB | MV3 configuration | Yes |
| `README.md`, `CONTEXT.md`, `BATCH_1_AUDIT.md`, `SPRITE_SPEC.md` | Markdown | 4.3 / 3.1 / 8.2 / 5.2 KB | Documentation | Documentation only; multiple stale statements (see §11/§13) |
| Audio | — | — | None exist | — |
| Fonts | — | — | None bundled (preview uses system UI fonts) | — |
| Tests/fixtures/build config | — | — | None exist | — |
| External references | `tairn_pixel_concept_1798183239970.jpg`, old browser evidence paths (`C:/Users/anubh/.gemini/...`), artifact dir | Not present | Referenced in `SPRITE_SPEC.md:6`, `BATCH_1_AUDIT.md:85` | Missing from repo (external) |

### 6.4 Duplicates, outdated and inconsistent assets

- **Duplicate/orphaned:** `tairn_walk.png` and `tairn_walk_2.png` are no longer referenced by code since commit 65ef6f8 replaced the 4-step walk with 12 frames; they remain in repo and are still advertised in `README.md:11` (stale). They resemble the idle image closely (static-like standing variations) and are inconsistent with the new walk frame set's scale (~319×223 vs 325–336×235–247).
- **Inconsistent set:** root poses vs walk sheet differ in scale/baseline/resolution style; fly frames differ wildly among themselves; roar clipped at top; airborne frames contain light-grey shadow strips; all sprites' matte residue against dark backgrounds.
- **Redundant code/assets in extension:** `src/core/dragon-renderer.js` + `src/assets/dragon.svg` are loaded/exposed for an alternate renderer that the content script never uses; `dragon.css` includes ~250 lines of SVG-only animation rules shipped in every sprite-mode injection.
- **Doc inconsistencies:** README claims `tairn_walk.png`/`tairn_walk_2.png` as "4-frame walk cycle" and says "aligned eyelid overlay", "tail-sway/wing-idle" animate idle, and "4-frame wingbeat" (actually 3 unique images in a 4-step sequence with `fly_mid` repeated); `SPRITE_SPEC.md` planned frame counts (walk 6, fly 6, idle 4, sleep 3, roar 5, takeoff/land 4, perch 3) are not what exists; `BATCH_1_AUDIT.md` describes emerald eye and older SVG state (now amber and upgraded); `CONTEXT.md` calls sprites "pixel-art" while active assets are high-colour illustrated rasters.

---

## 7. Animation Asset Inventory & Quality Audit

### 7.1 Existing registered animations — inventory table

Registry definitions are in `src/core/animation-registry.js:52-179`. "Frame count" = unique source images used; "Frame dims" = PNG pixel dimensions; "Frame rate" = pose change interval from `onFrame`; CSS durations where relevant.

| Animation name (ID) | Asset location | Format | Unique frames | Frame dims | Frame rate / duration | Loop | Implementation | Status |
|---|---|---|---|---|---|---|---|---|
| `idle-breathe` | `src/assets/sprites/tairn_idle.png` | PNG | 1 | 360×280 | CSS 3.6 s cycle | Loop | CSS `.dc-anim-breathe .dc-sprite-img` → `dc-sprite-breathe` (translateY 0→-1.5 px, scaleY 1→1.018) whole image | **Partially implemented** (whole-image breathing, not chest articulation; runs in sprite mode; observed as computed animation `dc-sprite-breathe`) |
| `eye-blink` | `#dragon-sprite-eyelid` div overlay over idle PNG (no closed-eye asset) | CSS div | 1 | 2.75%×1.85% of rig (~6.4×3.3 px rendered at 1.2×) | CSS 220 ms one-shot; controller timer 240 ms | One-shot | CSS `dc-eyelid-blink` scaleY 0→1.05→0 + opacity | **Broken visually / misaligned** (does not cover idle eye: geometry CONFIRMED; paused mid-blink screenshot OBSERVED no visible closure); hidden whenever `data-pose !== "idle"` (`dragon.css:64-66`) |
| `tail-sway` | None for active sprite; SVG `#dragon-tail-base/mid/tip` only | CSS (SVG) | 0 (sprite) | n/a | CSS 4.4 s loop | Loop | `.dc-anim-tail-sway` selectors target SVG IDs only (`dragon.css:320-359`); no `.dc-sprite-*` rules | **Not implemented for active renderer** (played in idle state and shown "Active" in preview status, but is a no-op on sprites); legacy SVG alt has cascading sway |
| `wing-idle` | None for active sprite; SVG `#dragon-wing-front/back` only | CSS (SVG) | 0 (sprite) | n/a | CSS 3.6 s loop | Loop | `.dc-anim-wing-idle` selectors target SVG IDs only (`dragon.css:362-386`) | **Not implemented for active renderer** (no-op on sprites; legacy SVG alt works) |
| `wing-flap` | No pose asset; applies to idle image in sprite mode / SVG wings in alt | CSS | 1 | 360×280 | CSS 0.85 s loop | Loop | `.dc-anim-wing-flap .dc-sprite-img` → translateY(0→-6 px) bob; also SVG wing rotate/scaleY rules (`dragon.css:100-102,388-412`) | **Partially implemented** (in sprite mode it is only a 6 px body bob, not wing flap; mostly superseded by fly-cycle for flight, but still exposed in preview animation list) |
| `head-observe` | `src/assets/sprites/tairn_idle.png` | PNG + CSS | 1 | 360×280 | CSS 2.4 s one-shot; registry duration 2400 ms | One-shot | CSS `.dc-anim-head-observe .dc-sprite-img` → rotate 0→-1.8°→+1.2°→0 of **whole sprite**; SVG alt rotates `#dragon-head` | **Implemented but semantically wrong in sprite mode** (whole image including feet/shadow rotates, not head); overridden to `animation:none` by later `.dc-anim-walk` rule while walking; trigger works in idle (scheduled 6–11 s) |
| `walk-cycle` | `src/assets/sprites/walk/tairn_walk_00.png` – `_11.png` | PNG frames | 12 | 360×280 each | 90 ms per frame (~11.1 fps), 12-frame loop = 1.08 s; `now`-based phase | Loop | Registry `onFrame`: `setPose(WALK_FRAMES[Math.floor(now / 90) % 12])`; CSS class `dc-anim-walk` sets `animation:none` on img; movement walks at 68 px/s | **Integrated but visually problematic** (geometry not normalized: baseline 259–268, width 325–336, 7% taller than idle; runtime sequence verified: walk_06→07→08…→11→00… advancing every ~90–100 ms) |
| `fly-cycle` | `src/assets/sprites/tairn_fly_up.png`, `tairn_fly_mid.png`, `tairn_fly_down.png` | PNG frames | 3 unique (4-step sequence: `up → mid → down → mid`) | 360×280 each | 150 ms per step (~6.7 fps), 600 ms loop; plus CSS `dc-sprite-flap` 0.85 s loop on img | Loop | Registry `onFrame`: `setPose(['fly_up','fly_mid','fly_down','fly_mid'][Math.floor(now/150)%4])`; CSS class `dc-anim-wing-flap` adds whole-image bob −6 px; movement flies 165 px/s | **Integrated but severely problematic** (`fly_mid` is 107 px tall vs 216/217, bottom 193 vs 248; 55 px vertical jump every 150 ms and 110 px scale collapse; CSS bob 0.85 s mismatched with 0.6 s pose loop; runtime sequence observed) |
| `sleep-rest` | `src/assets/sprites/tairn_sleep.png` | PNG + CSS | 1 | 360×280 | CSS 5 s loop; registry duration 5000 ms; state auto-wakes after 16 s (if not hidden) | Loop | Registry onFrame `setPose('sleep')` each frame; CSS `.dc-anim-sleep .dc-sprite-img` → `dc-sprite-sleep` scaleY 1→1.015 | **Integrated / working pose**; single static curled image with slight whole-image stretch; visually observed sleep screenshot; hidden-tab wake bug (§9) |
| `fire-roar` | `src/assets/sprites/tairn_roar.png` | PNG + CSS | 1 | 360×280 | CSS 1.6 s one-shot; state timer 1650 ms | One-shot | Registry onFrame `setPose('roar')`; CSS `.dc-anim-roar .dc-sprite-img` → scale 1→1.04→1.03→1 with translateY −3→−2→0; action channel | **Integrated / works functionally**; single static roaring frame with baked fire + whole-image pulse; source clipped at top row; observed roar screenshot |

**Controller/registry notes:** `durationMs` for loop animations is not used for timing (only non-loop timers and metadata); `targets` arrays are unenforced metadata; `walk-cycle` and `fly-cycle` use `now` rather than elapsed animation time so they start at an arbitrary phase (runtime walk started at `walk_06`). `AnimationController` runs all active channels concurrently; stage classes from idle (`dc-anim-breathe`, `dc-anim-tail-sway`, `dc-anim-wing-idle`) are **not removed** when entering `walk`, `fly`, or `roar` (observed in runtime class list during walk/roar), though later CSS cascade order neutralizes most conflicts in sprite mode (`.dc-anim-walk` sets `animation:none`; `.dc-anim-roar` appears after breathe/observe so wins). `sleep` stops `breathing` but leaves `tail`/`wings` channels active (no-op in sprite).

### 7.2 Planned animations from `SPRITE_SPEC.md` — not implemented

| Planned set | Planned frames | Actual state |
|---|---|---|
| Idle & blink | 4 frames (`idle_0`–`idle_3`: neutral, inhale, alert head-turn, exhale) + blink | **Not implemented** — only 1 idle frame; blink is CSS overlay |
| Walk cycle | 6 frames (contact R, down, pass, contact L, down L, pass L) | **Different implementation** — 12 sliced frames exist; planned 6-frame continuity-locked sheet not present; gait/registration unverified |
| Takeoff & landing | 4 frames (`takeoff_0/1`, `land_0/1`) | **Not implemented** — fly state starts immediately with fly poses; landing reuses fly-cycle until touchdown then snaps to idle |
| Flight loop | 6 frames (upstroke peak → sweep → level → down → deepest → recover) | **Not implemented** — 3 unique frames (up/mid/down) sequenced as 4 steps with duplicated `fly_mid`; no landing/takeoff transition frames |
| Sleep | 3 frames (curl down, inhale, exhale) | **Not implemented** — single sleep pose + CSS scaleY; no eyes-closed inhale/exhale frames |
| Fire roar | 5 frames (jaw crack, ember burst, full flame jet, sustained flicker, trailing wisps) | **Not implemented** — single roar pose with baked flame + CSS scale pulse |
| Perch / curious glance | 3 frames (perched, head tilt down/curious, tail swing) | **Not implemented** — no DOM perching or perch art (roadmap item in `CONTEXT.md`) |

### 7.3 Observed/inferred pixel-level animation evidence

- **Walk frame differences (CONFIRMED):** pairwise mean absolute RGB difference between successive walk frames is 6.7–16.6 (of 255) with 10.9%–30.4% of canvas pixels changing visibly (threshold >12). This shows the frames are genuinely different poses, not identical. The 12 frames advance sequentially at ~90 ms (runtime sampling: walk_06→07→08→09→10→11→00→01→02→03→04→05→06→07 over ~1.2 s). Full motion playback was not visually recorded. I inspected a zoomed leg strip across frames 00/02/04/06/08/10: leg configurations change modestly and some artifacts/matte fringing appear around limbs/shadow; the gait's quality is suggested to be imperfect but **not exhaustively judged in motion**.
- **Fly sequence (CONFIRMED):** runtime sampled `fly_down → fly_mid → fly_up → fly_mid → fly_down …` at ~150–166 ms intervals with CSS `dc-sprite-flap` active throughout. Asset geometry guarantees large vertical jumps (source bottom y=248 for up/down vs 193 for mid; source top 31/32 vs 86; the image is anchored at the stage top-left, so content appears 55 source px lower in mid — 55 × (232/360) ≈ 35 CSS px lower at the default 232 px preview stage width) and a sudden 109 src px (~70 CSS px) shrinkage in visual height, before popping back. This will read as a jump/teleport of the dragon twice per wingbeat.
- **Idle transitions (CONFIRMED geometry):** idle→walk: content height jumps from 223 to 235–247 source px while bottom baseline shifts ±9 px and width 319→325–336; noticeable scale/bounce pop when starting/stopping walking. Idle→fly: idle bottom 268 vs fly up/down 248 (20 px source higher, ≈13 CSS px) and top 45 vs 31/32; idle→sleep: width 319→300, top 45→39; idle→roar: top 45→0 (tall); landing→idle snap.
- **Blink geometry (CONFIRMED):** detailed in §5.3 #2 and §11.
- **Whole-image transform side effects (CONFIRMED by CSS):** `dc-sprite-breathe` scales/translates the `<img>` including feet and baked shadow with default `transform-origin: 50% 50%`; `.dc-sprite-rig` origin bottom center used for `.dc-facing-left` mirroring; `dc-sprite-observe` rotates whole img around center; `dc-sprite-roar` scales whole img around center; `dc-sprite-sleep` scales img around center. None of these are part-articulated.

### 7.4 Animation pipeline diagnosis (confirmed vs possible)

| Pipeline stage | Findings | Classification |
|---|---|---|
| 1. Character artwork | Pose-by-pose art differs in proportions, scale, framing, wing shape, and even colour counts (walk frames have ~2,000 colours vs root ~3,300–6,700; different rendering provenance). Small head/tiny amber eye; mace tail; heavy spikes. Matte/shadow residue. | **CONFIRMED** (proxy measurements, visual inspection) |
| 2. Sprite sheet generation | No single reference/rig evidenced in repo except `SPRITE_SPEC.md` prompt template instructing continuity against a reference; resulting frames violate that continuity; likely each pose generated independently and framed individually. Walk sheet came from a separate user-supplied sheet without re-scale/re-baseline normalization; root 8 normalized in d9b6b85 only by fitting each into 360×280 and roughly centring, not by content-bbox alignment (bbox heights still differ up to 110 px in fly). | **CONFIRMED** (bbox differences) / generation method **POTENTIAL** (no generation logs in repo) |
| 3. Frame extraction / sequencing | Walk frames sliced from external sheet (bboxes 325–336 wide, baselines 259–268); fly uses 3 poses repeated `mid`; no takeoff/land/idle/transition frames; pose index keyed to absolute `now`, not animation elapsed time; no dedup/no in-between generation. | **CONFIRMED** |
| 4. Asset dimensions & alignment | Uniform 360×280 canvas ✓, binary transparency mostly ✓, but **no content-bbox normalization**, no per-pose pivot/ground-baseline metadata, no scale normalization; `tairn_roar` touches top edge; baked shadow strings; 20–30 px transparent margins vary (idle top 45 vs fly 31 vs walk 17–27). Renderer positions stage by canvas top-left, so canvas placement *is* the only anchor. | **CONFIRMED** |
| 5. Animation timing | 90 ms walk (11.1 fps), 150 ms fly (6.7 fps), CSS puff 0.85 s conflicts with 0.6 s fly loop; blink timer 240 ms vs CSS 220 ms; roar timer 1650 ms vs CSS 1600 ms; durations acceptable for stylised look but `now`-phase randomizes start; no easing between poses; no foot-speed/stride matching (68 px/s walk with 1.08 s cycle = ~73 px per cycle, stride length not verified against art). | **CONFIRMED** |
| 6. Animation controller | Channelling works; CSS classes are global-on-stage selectors that collide between sprite and SVG definitions; idle channels not cleared on state changes; loop `onFrame` calls `setPose` every frame (guard prevents redundant src writes after first, but not zero cost); rAF loop stays alive during idle/CSS-only states; one-shot management based on timers; reduced-motion/pause stops rAF so movement/landing callbacks stall; no animation clock/blending/crossfade; `stopChannel` resets pose idle only when locomotion/action empty. | **CONFIRMED** (code) |
| 7. Behaviour scheduling | Works for documented states; landing lacks animation; head/walk conflicts; hidden-tab timer clearing can strand sleep/roar; random walk target can be near current position causing very short/zero-distance walk; walks use same cycle regardless of distance/speed; no direction-aware animation beyond mirroring. | **CONFIRMED** (code + runtime sampling) |
| 8. Chosen rendering approach | Full-frame raster pose swapping + whole-image CSS transforms inherently cannot deliver articulate expressive animation (separate head turn, jaw, blink, wing finger motion, tail wave, leg gait) or smooth transitions; every new animation requires a whole new consistent image set; the current art set is far from consistent. This is a real ceiling, not only an asset bug. | **CONFIRMED** (architecture analysis) |

---

## 8. Behaviour and Interaction Audit

### 8.1 Actual behaviour state machine

`BehaviourScheduler` (`src/core/behaviour-scheduler.js`) owns `state` in `'idle' | 'walk' | 'fly' | 'sleep' | 'roar' | 'drag'`. `_running` gates timers; `_autonomous` controls random transitions; `_idleCycles` counts idle transition rolls.

```mermaid
stateDiagram-v2
    [*] --> idle: startIdle(autonomous=true)
    idle --> walk: autonomous timer 7.5–14 s, roll < 0.42 (only if idleCycles < 4)
    idle --> fly: roll in [0.42, 0.78)
    idle --> roar: roll >= 0.78
    idle --> sleep: idleCycles >= 4 and roll < 0.45
    walk --> idle: movement.walkTo arrival callback
    fly --> land_move: movement.flyTo arrival
    land_move --> idle: movement.land arrival callback
    sleep --> idle: 16 s timer (only if autonomous; broken if tab hidden during sleep)
    roar --> idle: 1650 ms timer
    idle --> idle: click (blink + observe)
    sleep --> idle: click (wake)
    idle --> roar: dblclick (triggerRoar)
    walk --> roar: dblclick
    fly --> roar: dblclick
    sleep --> roar: dblclick (after click wake)
    any --> drag: drag move > 6 px (notifyDragStart)
    drag --> fly_land: pointerup (notifyDragEnd → land to ground)
    fly_land --> idle: land callback
    idle --> idle: autonomous disabled = no state timer
```

Notes / exact logic:

- **`setState(nextState)`** (`behaviour-scheduler.js:47-130`): clears state timer; assigns state.
  - `idle`: stops movement, stops locomotion/action channels, plays `idle-breathe`, `tail-sway`, `wing-idle`; reschedules blink/observe; if autonomous schedules next transition (7.5–14 s). Does **not** explicitly stop `head`/`eyes` channels (one-shots end via timers anyway).
  - `walk`: clears ambient timers; stops action; plays `walk-cycle`; picks `targetX = random * max(200, vw-280) + 20`; calls `movement.walkTo(targetX, callback→idle if still running & state walk)`. No timeout; movement arrival sets idle.
  - `fly`: clears ambient timers; stops action; plays `fly-cycle`; picks random targetX (same formula) and `targetY = random * max(120, vh*0.45) + 24`; `movement.flyTo(...)`; on arrival calls `movement.land(callback→idle if still running)`; no stop of fly animation during landing.
  - `sleep`: clears ambient timers; stops movement; stops action & breathing; plays `sleep-rest`; if autonomous sets 16 s timer→idle. Note `tail`/`wings` channels left active.
  - `roar`: clears ambient timers; stops movement; stops locomotion; plays `fire-roar`; 1650 ms timer→idle (regardless of autonomous flag).
  - `'drag'` is never passed to `setState`; set directly in `notifyDragStart()`.
- **Autonomous transition roll** (`basis:167-191`): scheduling only in `idle`, `_running`, `_autonomous`, not hidden. Delay 7500+rand·6500 ms. On fire, if reduced motion → reschedule without changing state. Else `_idleCycles++`; if `_idleCycles >= 4 && roll < 0.45` → sleep; else if `roll < 0.42` → walk (effectively only before cycle 4); else if `roll < 0.78` → fly; else → roar. Consequence: from cycle 4 onward there is **no walk** (sleep 45%, fly 33%, roar 22%), i.e., long-term idle tends toward fewer walks and periodic sleep. After sleep the 16 s timer resets `_idleCycles = 0` and returns idle. After walk/fly/roar, `_idleCycles` is not reset (only sleep resets), so `_idleCycles` monotonically climbs and after 4 total transitions walk stops being selected for the rest of the page session (except sleep resets it). Subtle behaviour bug/design quirk (**CONFIRMED** code).
- **Ambient timers** (`_scheduleNextBlink`, `_scheduleNextObserve`): only in `idle`; blink delay 2800+rand·3400 ms, 18% chance of a second blink 310 ms later; observe delay 6000+rand·5000 ms; both skip if reduced motion. They are cleared in non-idle states (`_clearAmbientTimers` in walk/fly/sleep/roar) and re-created in idle. Double-blink timer cleared when leaving idle.
- **Visibility handling** (`constructor:26-38`): on `document.hidden` true → `_clearTimers()` (ambient + state timer). On visible: reschedules blink/observe and, **only if `state === 'idle'`**, next transition. So if hidden while `sleep` (its 16 s wake timer was cleared) or `roar` (its 1.65 s return timer cleared), on return to visible no timer is restarted and scheduler remains in `sleep`/`roar` indefinitely until a click/drag changes state (sleep wakes on click; roar does not handle click → stuck in `roar` state with no timer; clicking only plays blink/observe which are outweighed by roar CSS, and `_stateTimerId` never rescheduled). Walking/flying are not timer-driven for completion (movement arrival callbacks still fire once rAF resumes, since rAF was paused by controller), so they recover. **CONFIRMED** by code; not runtime-tested with hidden tab (browser tool cannot easily background tab; confidence high).
- **`reduce-motion`**: controller pauses rAF and toggles `dc-reduced-motion`; CSS media query also disables all animations/transitions. Scheduler explicitly avoids autonomous transitions and ambient blink/observe when `isReducedMotion()`. But manual/preview state buttons can still set walk/fly; movement won't advance because rAF is stopped. Dragging works (direct pointer position) but on release `notifyDragEnd` sets `state='fly'`, calls `movement.land(cb)`; without rAF, `land` never resolves → dragon stuck hovering at drop point and scheduler state `fly` until reduced-motion is disabled. `pause()` has the same landing-freeze consequence. **CONFIRMED** code.
- **`startIdle(autonomous)`**: sets `_running=true`; sets autonomous; `setState('idle')`. Preview autonomous checkbox calls this; toggling off while in walk/fly etc. waits until return to idle to stop scheduling. `triggerRoar()` sets `_running=true` if false.
- **`notifyUserClick()`**: if `state === 'sleep'` → `_idleCycles=0; setState('idle')`; else `animationController.play('eye-blink'); play('head-observe')` regardless of state. During walk, walk CSS rule later in stylesheet overrides observe (`animation:none` on `.dc-anim-walk .dc-sprite-img`), and blink overlay is hidden when non-idle, so click during walk/fly gives no visible feedback. During roar, roar CSS (later) wins; click still silently calls plays. In idle, blink is misaligned (see §5/§11) and observe rotates whole sprite. Blink/observe one-shots have their own channel timers; they may overwrite scheduled ambient timers? `play()` on same channel calls `stopChannel` but scheduler's future ambient timer remains; harmless.
- **Drag flow** (`interaction-controller.js:40-93`, `behaviour-scheduler.js:147-165`, `movement-engine.js:97-107`): left `pointerdown` on rig records start/offset, captures pointer. Window `pointermove` if >6 px from start → `movement.startDrag()` (mode drag, clears callback), `scheduler.notifyDragStart()` (clear all timers, state='drag', stop action, play `fly-cycle`), then every move `movement.setDragPosition(clientX+offsetX, clientY+offsetY)` clamped to bounds. `pointerup`: if moved → `scheduler.notifyDragEnd()` sets state='fly' and `movement.land(callback→idle)` (fly-cycle continues); otherwise treated as click → `notifyUserClick()`. `dblclick` listener on rig → `triggerRoar()`. There is no `pointercancel` handler, no `touch-action` CSS, and `pointermove/up` are passive window listeners; pointer capture is attempted on rig.
- **`dblclick` side effects**: browser fires pointerdown/up/click twice before dblclick; so a double-click on idle dragon triggers two `notifyUserClick` (blink/observe plays) then `triggerRoar` → roar state. On sleeping dragon: first click wakes to idle, second click blinks/observes, then roar. Functionally acceptable but redundant.
- **Roar during drag**: `dblclick` could occur while dragging; `triggerRoar` sets state roar and stops movement mode (`stopMoving` → mode idle) while pointer still captured; subsequent moves set drag mode again without `notifyDragStart` (state stays roar), and pointerup calls `notifyDragEnd` → state fly + land. Edge case; **POTENTIAL**.
- **`triggerRoar()` does not stop `wings`/`breathing` channels**, only locomotion/action? It calls `movementEngine.stopMoving()` and `animationController.stopChannel('locomotion')`, then play `fire-roar` (action channel stops any action). Leftover idle CSS classes remain on stage; cascade allows roar rule to win on `.dc-sprite-img` (roar defined later than breathe/observe and equal specificity). On exiting roar via idle, `stopChannel('locomotion')`/`action` resets pose? `stopChannel('action')` resets pose idle if no locomotion/action, good.
- **Sleep entry during leftover `head-observe`**: observe one-shot duration 2.4 s; entering sleep from idle only possible via timer after 7.5–14 s in idle; observe may be mid-flight rarely; `_clearAmbientTimers` doesn't stop head channel; sleep-rest adds sleep class; CSS sleep rule (later) wins on transform; fine. On exiting sleep click, `setState('idle')` reschedules.
- **No mouse hover/gaze**: there is no hover listener, cursor tracking, scroll reaction, text selection reaction, page element awareness, sound, or speech. Browser navigation: full navigation recreates overlay at corner (position not persisted); SPA navigation leaves dragon as-is. Inactivity is only tab-visibility/scheduler idleness; no page-level inactivity or "sleep after idle" beyond `_idleCycles>=4`.
- **Random behaviour repetition**: with default timers, an idle dragon mostly stays idle (7.5–14 s between transitions) and picks one of walk/fly/roar/sleep; sleep at most every 4+ idle cycles; blink 2.8–6.2 s; observe 6–11 s. The state pool is only 4 autonomous behaviours; deterministic `now`-based frame phase and same cycle each time makes repetition noticeable over long sessions (**POTENTIAL**, not measured in a live session).

### 8.2 Behaviour table

| Behaviour / interaction | Implemented? | Works? | Issues | Evidence |
|---|---|---|---|---|
| Idle pose / breathing | Yes | Partially | Whole-image scale/translate breathing only; feet/shadow scale slightly; no chest/tail/wing idle articulation in sprite mode | CONFIRMED (CSS, runtime computed anim `dc-sprite-breathe`), OBSERVED static idle |
| Blinking | Yes | Visually broken | Eyelid overlay misaligned (geometry); flat rounded rect; hidden for non-idle poses; drift from breathing transform; SVG alt blink works on SVG eye | CONFIRMED geometry, OBSERVED mid-blink no visible closure |
| Head observe | Yes | Semantically wrong in sprite mode | Rotates entire sprite ±1.8° around centre; no effect while walking (CSS order); works as real head rotate in SVG alt | CONFIRMED |
| Tail sway | Registered, no active asset | No in sprite mode | CSS selector targets SVG IDs absent in sprite shadow DOM; status/preview claims active | CONFIRMED |
| Wing idle | Registered, no active asset | No in sprite mode | Same as tail-sway | CONFIRMED |
| Walk | Yes | Partially | 12-frame cycle runs; severe registration/scale drift; random start phase; no foot-speed sync; short-distance walks can complete before full cycle | CONFIRMED (runtime sampling + geometry) |
| Fly | Yes | Partially (severe visual pops) | 3 unique poses with 55 px / 110 px geometry jumps; CSS bob mismatched; no takeoff; pose loop continues during landing | CONFIRMED (runtime sampling + geometry) |
| Running | No | Not implemented | No run state, animation, or faster walk; `fly` is only fast locomotion | CONFIRMED (no code) |
| Sleep | Yes | Works visually | Single curled pose; breathing stretch 5 s; hidden-tab wake bug; click wakes correctly | OBSERVED screenshot; CONFIRMED code |
| Roar | Yes | Works functionally | Single pose + CSS pulse; top-clipped asset; hidden-tab stuck-state bug; dblclick double-triggers clicks first | OBSERVED screenshot; CONFIRMED code |
| Click | Yes | Partially | Sleep→wake works; idle→blink+observe (weak due blink/observe issues); no acknowledgment while walking/flying; entire rectangular rig captures clicks | CONFIRMED geometry/observed elementFromPoint |
| Double-click | Yes | Works but quirky | Triggers roar via scheduler; two click acknowledgments precede; can fire while dragging | CONFIRMED code |
| Drag & drop | Yes | Implemented, not runtime-tested | Pick-up plays fly-cycle while held; clamps within bounds; release glides/lands to ground (not previous height); reduced motion/pause stalls landing; no pointercancel/touch-action; double-click/dblclick edge cases | CONFIRMED code; drag not exercised in (UNKNOWN runtime feel) |
| Hover | No | Not implemented | No hover/gaze/pointer awareness | CONFIRMED (no listeners) |
| Autonomous scheduler | Yes | Works with bugs | Random states observed moving autonomously in preview; transition probabilities skew after idleCycles≥4; timers cleared on hidden and not resumed for non-idle states; sleep resets cycles | OBSERVED movement; CONFIRMED code |
| Scroll reaction / perching | No | Not implemented | Fixed overlay independent of scroll; no page element detection or perch logic (roadmap) | CONFIRMED |
| Visibility handling | Yes | Partially | rAF pauses/resumes; CSS paused; scheduler timers clear on hidden; stuck sleep/roar on visible; movement paused midair resumes on visible | CONFIRMED code |
| Reduced motion | Yes | Partially | CSS animations off + scheduler suppresses autonomous/ambient; rAF stopped; drag landing/pause freeze; manual state buttons still allowed in preview | CONFIRMED code |
| Storage | Yes | Mostly unused | `dragonScale` read at init; no extension UI writes it; preview writes localStorage but ignores saved value on boot | CONFIRMED |
| Page click pass-through | Yes outside rig | Partially | Works outside the 232×180 rectangle; **inside rectangle transparent corners intercept**; z-index near max; shadow open | OBSERVED (`elementFromPoint` at rig top corners returns inner `dragon-sprite-rig`; point 20 px left returns page content `stage-info`) |
| Browser navigation / lifecycle | Standard content script | Partially verified | State not persisted across navigation; overlay re-created; no background/service worker; real Chrome injection never verified; fullscreen behavior unknown | CONFIRMED code / UNKNOWN runtime |

### 8.3 Personality expression assessment

Current personality is expressed only through: autonomous random state changes (walk/fly/sleep/roar), a subtle whole-body breathing scale, a tiny misaligned blink, a whole-body observe rock, a curled sleep still, a fire-breathing roar still, and mirroring based on travel direction. There is no facial expression variety, gaze/eye tracking, tail/wing body language during idle in sprite mode, sound, reactivity to page content, cursor awareness, perching, or reward for interaction. The character's design reads fierce rather than endearing. Net result: the **companion fantasy is weakly expressed** even where code runs; most of the "alive" feeling would have to come from animation quality, which is currently the weakest link.

---

## 9. Rendering Approach Evaluation: 2D vs 2.5D vs Full 3D

> Scope: evaluate the three approaches for **Chrome Dragon's requirements**: a small expressive browser companion injected on arbitrary pages, MV3 content-script constraints, Shadow DOM overlay, readable at ~100–130 px rendered height (current defaults are larger), low enough CPU/GPU/memory to run on every tab all day, no interference with host pages, realistic solo/AI-assisted asset workflow, and the need for consistent, expressive, lively animation (blink, glance, breathing, wing/tail/leg mechanics, transitions).

### A. Traditional 2D

Technologies considered: SVG; layered illustrations; sprite sheets; CSS animation; Canvas 2D.

- **Visual quality:** Can be excellent; illustration quality is limited only by art skill/model. Current sprite assets are detailed. Vector SVG can be crisp at any scale but tends toward simpler flat shading unless heavily authored. Frame-by-frame sprite animation can capture organic nuance but needs a large consistent frame set.
- **Character expressiveness:** Highest ceiling for *drawn* nuance per frame (squash/stretch, facial acting), but in practice expensive: expression changes (blink, eye direction, jaw, brow, ear/horn tilt) and secondary motion each need separate frames or layered overlays. Current project demonstrates the failure mode: 1 idle expression, 1 blink hack, 1 sleep pose, 1 roar pose, 3 flight poses, 12 walk poses.
- **Animation limitations:** Full-frame pose swapping gives hard cuts unless many in-betweens exist; no independent limb/head/tail control; whole-image CSS transforms are not articulation (they move feet, shadow, and ground contact together). Sprite sheets require exact registration/baseline/scale discipline across every frame. SVG/CSS articulated rigs (like the existing alt SVG) allow independent bones/parts (current SVG has 25 articulated IDs) but authoring rich anatomy in SVG is time-consuming and tends to look vector-flat without texture; CSS transform rigs on layered raster art ("cut-out") blur into 2.5D.
- **Asset creation complexity:** Low per single pose, high per complete consistent animation set (idle 4+, walk 6–12, flight 6–8, takeoff/land, sleep, roar 5, perch, transitions, blinks) because every frame must be independently produced and matched. The project's current 20 images did not yield even one clean consistent cycle, showing the difficulty of pose-by-pose consistency without a rig/reference pipeline.
- **Runtime performance:** Best in class. Static PNG/SVG/CSS transform animations are GPU-composited; minimal JS; works in Shadow DOM; no canvas/WebGL context. Current code additionally runs an unnecessary rAF loop and preloads all sprites, but that is avoidable. Memory is a few MB of decoded images at most.
- **File size:** Current sprites ~1.16 MB for 20 frames (45–100 KB each PNG at 360×280 due to high colour count). A full animation library at 6–12 frames × many states could easily reach 5–15 MB unless optimized (palette reduction, WebP/AVIF, atlases, smaller source resolution like 256×256 or 192×192). SVG text is tiny (14 KB) but detail-limited.
- **Consistency of anatomy:** Hard across independently generated/illustrated frames; feasible if frames are derived from a single master rig/model or traced frame-by-frame (rotoscope) from a 3D/2D puppet. Current evidence shows independent-pose inconsistency.
- **Suitability for a small browser companion:** Strong for runtime (lightweight, CSS compositing, Shadow DOM, CSP-friendly inline styles), weak for expressive articulated behaviour and animation iteration speed unless paired with a strict master/rig pipeline. Pixel-art style specifically can be made consistent with a pixel-perfect base + frame program, but at 100–130 px height detail budget is tiny.

### B. 2.5D

Interpretation used here: layered 2D character parts independently animated with depth/pseudo-perspective cues — e.g., a single master illustration cut into head, jaw, eyelids, neck, torso, wings (with separate finger/membrane layers), legs, tail segments, spikes, shadow; animated in CSS/Canvas2D with rotations, scaling, overlap ordering, subtle parallax/head-tilt "turning" via part swapping or small perspective transforms; or an orthographic 2D puppet rendered through a 3D-ish transform stage. Not full 3D geometry.

- **Visual depth:** Good to very good. Because all parts come from **one** master illustration, the character design stays consistent; layering (far wing behind body, near wing in front, far-side legs darkened, tail segments overlapping) and additive lighting/shadow overlays give more depth than flat sprites. Limited true perspective/rotation: side-view character; "turn head" is faked by tilting/offsetting or swapped layers; front/back 3/4 views need additional master art.
- **Animation flexibility:** High for secondary motion and expressiveness: continuous procedural blinking (eyelid/lid layers), eye gaze via pupil overlay, jaw open for roar, breathing via torso scale/neck bob, head tilt/turn, individual wing fold/flap with finger flex, tail wave through segments, leg walk cycles by joint rotations, ear/horn follow-through, squash/stretch, drag dangle. Continuous parameters rather than discrete frames. Needs careful joint design (overlap covers, pivot coordinates) and animation curves to avoid "paper puppet" feel; line-art style hides seams better than painterly shaded art; current raster sprites would show seams/lighting mismatch if cut from painted poses.
- **Character consistency:** Excellent if built from one master/rig; every pose shares proportions/palette/matte. This directly addresses the project's biggest failure (pose-by-pose drift, mismatched flight frames).
- **Expressiveness:** High. The character can feel intelligent through continuous eye/head/tail reactions (look toward cursor, blink, ear/horn twitch, head tilt). Approachable design (oversized head, emerald eyes) translates well to expressive rig parts and small sizes (strong silhouette shapes, large eyes).
- **Asset creation requirements:** Need a production-grade **layered master** (PSD/Krita/Figma/vector layers or separate PNG/SVG layers) authored specifically for rigging: separate head, jaw, eyelid/eyes, neck, torso, upper arms/forearms/hands or wing bones, wing membrane panels, each leg upper/lower/foot with paws/claws, tail 4–8 segments, spikes, ground shadow. Occlusion zones must be painted behind/below each layer. Ideally 2–3 viewpoints (side neutral, maybe front/3-quarter for head or mirrored) and expression variants. This is a substantial illustration task, but far less than dozens of frame-perfect sprite frames, and it is a **one-time character design lock** that then unlocks all animations.
- **Technical complexity:** Medium. Can be implemented with DOM/SVG elements + CSS transforms (cheap, accessible, Shadow DOM friendly), or Canvas 2D for more control and fewer DOM nodes. Requires a small skeleton/pivot system, animation state/timeline interpolation, and possibly a sprite/atlas of parts. No WebGL required. More engine code than sprite swapping (pivot hierarchy, interpolation, per-part transforms), but modest; works in content script. Layering/ordering and seam masking need care. Could also be authored in Spine/DragonBones/Rive and exported as runtime format/baked frames, but adds tooling/licensing/player weight in extensions.
- **Browser performance:** Very good. A few dozen layers with CSS transforms or a 2D canvas at 200×200 px is trivial on desktop; idle animation can be driven by CSS/rAF only while visible; lower cost than full 3D WebGL. Memory modest (layers smaller than full-frame sprites if cropped). GPU compositing okay; keep DOM layer count reasonable (~20–50). Canvas 2D redraw at 30/60 fps only of a small region is fine; CSS transforms can even be paused when idle/hidden.
- **File size:** Smaller than equivalent frame-by-frame sprite library: one master layer set (e.g., 10–25 PNGs/SVGs at ~1–2× target resolution) likely ~0.5–2 MB lossless or less in WebP; SVG layers tiny (but style considerations). No multi-frame explosion for new animations.
- **Suitability for Chrome Dragon:** **Strong candidate** if the team is willing to invest in a layered master illustration and a lightweight puppet/animation system. It directly addresses expressiveness (eyes/head/tail/wings), consistency (single master), performance, size, and the brief's 100–130 px target. Main risks: art must be designed for rigging (avoid baked lighting that breaks when parts rotate, handle joint seams), limited rotation/perspective, and requires real animation craft (easing, follow-through, overlap) to avoid looking like flat paper cut-outs. Could start with an isolated experiment: cut the existing idle into layers is not recommended (its lighting/matte issues would show); better produce one clean master specifically for 2.5D.

### C. Full 3D

Technologies considered: Blender; GLB/glTF models; Three.js; WebGL; rigging and skeletal animation.

- **Character modelling requirements:** High: a clean low/mid-poly stylised dragon (probably 20k–100k triangles after optimising or even 5k–20k for a small companion), sculpt + retopo + UVs + hand-painted or baked PBR textures/materials; separate mesh for eyes/wings/tail/claws; LODs for small rendered size (100–130 px means many details are subpixel). The model must look appealing in silhouette and survive extreme small-size rendering; semi-realistic PBR at 120 px often turns muddy compared to stylised illustration unless textures are carefully authored.
- **Rigging requirements:** Real skeletal rig(s) or blendshapes: spine/neck/head/jaw/eyelids/eyes, wing arm/fingers/membrane bones (or wing shape keys), 4 legs IK/FK, multi-bone tail, spikes; skinning weights; control rig for animators. Significant technical-art skill/time; iteration/export pipeline needed.
- **Animation capabilities:** Highest: explicit expression blendshapes (blink, pupil direction, jaw, brow), continuous procedural secondary motion, physics-like wing/tail follow-through, head look-at cursor or camera, walk/run cycles with foot IK on arbitrary ground, takeoff/landing/perch transitions, draggable dangle physics. Reuse of a single animation library across poses; 2.5D/2D views derived by camera. Layered crossfades trivial via AnimationMixer. This is the cleanest solution to everything the current sprites fail at.
- **Lighting & materials:** Full real-time lighting possible (rim light for both light/dark pages, environment adaptation, emissive emerald eyes, glow/fire particles). But consistent attractive lighting on arbitrary webpages requires either baked/controlled lighting rig or dynamic lighting tuned per theme; real-time shadows cost; materials need tuning at tiny size. Could use unlit/toon shading for readability and cheap cost.
- **Camera & perspective:** Full 3D camera, but for a 2D-like side companion you'd likely lock to orthographic/side view with subtle parallax; 3D buys consistency and rig reuse more than it buys visible 3D rotation. Full 3D orbit would change the product feel and could distract on webpages.
- **Runtime performance:** WebGL via Three.js (or raw WebGL). For a small companion at 100–130 px it is feasible on modern hardware but far heavier than CSS sprites/layers: per-tab WebGL context (browsers cap active WebGL contexts per page; many sites already use WebGL; content-script injecting another context risks context loss, driver/GPU quirks, and battery drain); Three.js runtime several hundred KB minified (exact tree-shaken size depends on build; ~600 KB+ unminified-ish typical, compressed still significant) — must be bundled into extension and injected into isolated world; memory for geometry/textures/shaders; shader compile hitches on injection; must render continuously for idle breathing unless render-on-demand carefully engineered; GPU usage across many open tabs is a real concern. Fallback if WebGL unavailable/blocked (software rendering) needed. CSS 3D transforms are not suitable for skinned meshes.
- **File size:** GLB with textures typically 1–10+ MB for a detailed creature (compressed Draco/KTX2 may reduce; meshopt available but adds decoder). Animations embedded or separate; textures biggest. Extension package size grows; each tab decodes/loads model unless cached by browser.
- **Integration complexity:** High. Need asset pipeline (Blender scenes, GLB export, glTF optimiser), Three.js/WebGL renderer class implementing the same renderer contract (`stageEl`, `setPosition`, `getStageDimensions`, `setFacing`, `setScale`, interaction hit target), shadow DOM overlay with `<canvas>` inside (WebGL in shadow DOM works), resize/DPR handling, visibility pause/resume and WebGL context lost/restored handling, CSP-safe bundled script (no external CDN in MV3), frame budget management, hit-testing (canvas rectangle worsens the existing transparent-hitbox problem unless pixel/alpha or mesh raycast hit testing), and a fallback for reduced-motion/low-power. Preview harness works the same. Real Chrome extension verification critical. Licensing of Three.js (MIT) fine; asset tooling Blender open source.
- **Browser extension compatibility:** MV3 allows bundled WASM/JS and WebGL in content scripts/off-DOM; no remote code allowed. Rendering a WebGL canvas inside Shadow DOM is supported, but integration risk is highest of the three. Must avoid saturating GPU per tab; bots/low-end devices; battery/thermal. Content scripts on pages that block WebGL or have strict memory may fail; context limits.
- **Long-term maintainability:** Once built, a 3D rig + animation clips are highly maintainable and extensible (new behaviours = clip/procedural params + scheduler); but the asset pipeline requires Blender skills/tooling and versioned source files (`.blend`, FBX/GLB source), texture baking, and a renderer integration that is more complex than DOM/CSS. If the team lacks 3D artist/animation capability or the product only needs a side-view companion at 120 px, 3D may be overkill. However, if 3D source is available, 2D/2.5D sprite frames could even be **baked out from the 3D rig** for a lightweight runtime (best of both worlds: 3D consistency at authoring time + 2D/2.5D sprites/layers at runtime).

---

## 10. Comparison Table: 2D vs 2.5D vs Full 3D

Ratings are relative for this project's context (small always-on browser companion, 100–130 px target, expressive/consistent character, MV3 content-script deployment, solo/small-team/AI-assisted asset production). They are reasoned assessments, not experimental results; no approach has been prototyped beyond the current 2D sprite implementation (and the archived pixel-art canvas experiment). Confidence: medium.

| Criteria | 2D (current sprite / SVG / canvas) | 2.5D (layered cut-out rig / pseudo-depth) | Full 3D (Blender + GLB + Three.js/WebGL) |
|---|---|---|---|
| Visual quality potential | High per illustration; crisp SVG or detailed raster; current assets show good detail but pose-to-pose inconsistency. Ceiling depends on art pipeline; pixel-art at 100–130 px limits detail. | High; single consistent master + layered depth/shading can look more "alive" and crafted than full-frame sprites; limited true perspective/turning. | Highest ceiling for lighting/material/animation cohesion; at 100–130 px PBR detail can turn muddy unless stylised; strong silhouette and effects possible. |
| Character consistency | Poor if poses generated separately (observed); good if frames derived from one rig/master/model (not currently done; SVG alt is consistent-ish but simpler). | Excellent if built from one layered master; all parts/animations share exact proportions and palette. Requires master art upfront. | Excellent by construction (single model/rig/textures); also good for consistency across future animations/expressions. |
| Animation flexibility | Low with full-frame swaps + whole-image CSS (current); medium with many hand-authored frames; medium-high with SVG rig (legacy alt, limited art fidelity/articulation); facial/tail/wing articulation costly. | High: independent eyes/eyelids/jaw/head/neck/wings/legs/tail; procedural continuous motion, crossfades, overlays. Limited to 2D side-view rig; extreme poses need extra layers/cheat art. | Very high: skeletal + blendshape + procedural + physics-like; look-at, IK walk/takeoff/land, expression blending, camera angles. Most technical but most capable. |
| Expressiveness | Low–medium with sprites unless many expression frames; current has 1 expression + wrong eye colour/tiny eye. | High: big eyes with gaze/blink, head tilts, jaw, tail/wing body language, squash/stretch; ideal for approachable companion. | Very high: full facial rig, eye tracking, ear/horn/tail follow-through, subtle lighting mood; risk of uncanny/overkill if mis-tuned at tiny size. |
| Development complexity | **Low** runtime (current code exists; CSS+DOM+rAF). Fixing pipeline and adding a proper timeline/rig is moderate. | **Medium**: need layered master spec, pivot/skeleton data, per-part animation system/timeline, occlusion ordering, hit-testing; still 2D DOM/Canvas, no WebGL. | **High**: model/retopo/UV/texture/rig/weights/animation clips; GLB pipeline; Three.js/WebGL renderer in shadow DOM; context loss, DPR, hit-test, fallback, bundle size. |
| Asset creation complexity | Per-frame high for consistent multi-frame cycles (current 20 PNGs still inconsistent); per single pose low; pixel-art frames require strict palette/grid discipline. | **Medium**: one layered master illustration (15–30 layers) + optional expression/layer variants; much less than dozens of frame-perfect sprites; requires designing for joint overlap and no baked cross-part shadows. | **High**: 3D sculpt/model/textures/rig/skinning/animation/export; needs 3D skills and toolchain; reusable across all animations and can bake 2D frames. |
| Runtime performance | **Excellent**: static PNG/SVG + CSS GPU transforms; tiny JS; idle can be near-zero cost if rAF optimised. Current implementation adds unnecessary rAF/preload but acceptable. | **Very good**: ~20–50 DOM/SVG layers with CSS transforms or small Canvas2D redraw; can animate idle at 30–60 fps with little CPU/GPU; no WebGL context; watch DOM paint/layout if many filters. | **Moderate–Heavy**: WebGL context per tab, shader compile, GPU/CPU/battery, memory; Three.js bundle; context limits; must pause/render-on-demand; overkill for 120 px companion without careful optimisation. |
| Memory / GPU requirements | Very low GPU; CPU tiny; decoded PNG memory a few MB; no WebGL context. | Low GPU/CPU; memory proportional to layer atlas/master (~1–3 MB); optional single 2D canvas. | Highest: GPU context, textures, VBOs, shader programs, JS engine memory (Three.js); multiple tabs amplify; fallback path needed. |
| File size | Current 1.16 MB for 20 frames; full animation library grows fast (5–15 MB) at 360×280 lossless PNG; optimisable to <1–3 MB with WebP/atlases/smaller frames. SVG alt 14 KB. | Compact: one layer set ~0.3–2 MB (PNG/WebP) or SVG layers tens of KB; far smaller than equivalent frame library. | Largest: GLB + textures ~1–10 MB+ typical; Three.js runtime several hundred KB minified–compressed; total extension growth notable. |
| Maintainability | Runtime code simple; content/art iteration slow and error-prone (every change = redraw many frames, re-register); the project already shows doc/asset drift. | Good: animation logic is code/curves, reusable; adding a behaviour = new parameter/clip using existing layers; art changes reuse rig if layered source maintained. Needs rig/animation discipline and layered source files. | Good long-term if source `.blend`/rig preserved; content pipeline has more tools/versioning; runtime integration and debugging (WebGL, perf, extensions) more specialised. |
| Browser suitability (MV3 content script, arbitrary pages) | **Best**: CSS/DOM/SVG in Shadow DOM; CSP considerations limited to style injection/fetch; works everywhere; small footprint; no GPU context conflict. | **Very good**: DOM/SVG/Canvas2D in Shadow DOM; minimal CSP/GPU risks; many pages already have canvas but 2D context is lightweight; hit-test can use per-part alpha/layers. | **Most demanding**: WebGL context limits/pressure on pages that use WebGL (games, maps, design tools), GPU driver/battery concerns, CSP-safe bundled JS, context loss; still feasible in MV3 but highest integration risk and lowest suitability for an always-on across-tabs toy. |

### 10.1 Reasoned assessment (not a "winner" by assumption)

- **For the current project's actual constraints** (small always-on companion across arbitrary pages, MV3 content-script injection, tight performance/battery budget, need for much better expressiveness/consistency, existing codebase with a working 2D Shadow DOM architecture and channel controller), **2.5D layered rigging deserves the strongest next experiment**. It addresses the observed failures (pose inconsistency, no articulation, no expression) while keeping the lightweight runtime and Shadow DOM architecture; its main cost is authoring a single rig-ready master illustration and building a modest puppet animation system. It can also absorb a 3D-authored master if later desired (bake/export layered parts/frames from 3D).
- **Traditional 2D is not dead.** The current 2D approach is worth salvaging/improving at least to a clean baseline: fix the obvious asset/registration defects, replace the misaligned blink, establish a single reference-consistent frame pipeline (ideally derived from one rig/model rather than text-to-image per pose), and decide whether the desired style is crisp pixel art or illustration. If the team chooses hand-drawn frame animation and has or can obtain consistent frame production from a single master, 2D has the lowest runtime cost and can be excellent. What is not worth continuing is **pose-by-pose generated full-frame sprites with whole-image CSS faking articulation**.
- **Full 3D is justified only if** the ambition is a long-lived, richly expressive character with many animations/expressions and the team has/obtains 3D asset capability; or if 3D is used as an **authoring source** to bake consistent 2D/2.5D assets for the lightweight runtime. Building a WebGL/Three.js per-tab companion for a 100–130 px overlay is a high-risk, heavy solution relative to the product's current scope, especially with no real Chrome extension verification yet.
- **Decision recommended:** Do not switch the production renderer yet. Run isolated, time-boxed experiments: (a) fix current sprite pipeline enough to judge 2D ceiling with a consistent master-derived mini-set; (b) prototype a 2.5D layered puppet of the new character brief using one master; (c) if 3D skills/assets are available or can be generated, prototype a low-poly rigged GLB rendered with Three.js in the preview (and measure per-tab cost). Compare against a written scorecard (expressiveness, time-to-new-animation, visual consistency at 100–130 px on light/dark, FPS/CPU/memory/bundle size, extension integration risk). Then choose, with reversibility.

---

## 11. Technical Quality and Performance Findings

### 11.1 Checks actually run during this audit

| Check | Result |
|---|---|
| `node --check` on all 9 JS source files | **PASS** (9/9 syntax OK) |
| `manifest.json` JSON parse + file reference existence (content scripts, icons, web-accessible resources incl. globs) | **PASS** (valid JSON; no missing references) |
| `dragon.svg` XML parse; ID uniqueness | **PASS** (valid XML; 38 IDs; 0 duplicates) |
| `DEFAULT_POSES` asset existence (18 paths) | **PASS** (all exist) |
| `preview/index.html` loaded over `python -m http.server 8123` in Chromium-based in-app browser | **PASS** (loaded; 0 console errors; UI rendered; state log active) |
| Preview runtime checks (geometry, computed animation, pose sampling, elementFromPoint, state transitions, screenshots) | Performed; results embedded in findings below |
| Image metadata/alpha/bbox/color analysis of 20 sprite PNGs + 3 icons | Performed (Python/Pillow + .NET System.Drawing) |
| Real Chrome unpacked-extension load + injection on live `http(s)` page | **NOT PERFORMED** (could not be done with available tools; earlier audit also left PENDING) |
| Long-session memory/CPU profiling, WebGL/GPU, accessibility audit, multi-tab | **NOT PERFORMED** |

### 11.2 Findings register

| ID | Severity | Finding | Evidence / affected files | Impact | Recommendation | Class |
|---|---|---|---|---|---|---|
| **F-01** | **High** | `fly-cycle` pose geometry is inconsistent: `fly_mid` bbox 320×107 bottom 193 vs `fly_up`/`fly_down` 320×216/217 bottom 248; repeated every 150 ms, plus separate 0.85 s CSS bob on 0.6 s pose loop. | CONFIRMED: image bbox measurements; `src/core/animation-registry.js:142-147`; `src/styles/dragon.css:100-102,129-136`; runtime sampled `fly_down→mid→up→mid`. | Severe vertical/scale pop twice per wingbeat (~55 px source ≈35 CSS px at preview, plus ~110 px source height collapse); flight looks broken; lies at heart of "sprite animation unsatisfactory". | Do not try to fix with CSS offsets only; re-author/regenerate a continuity-locked flight set with shared scale/baseline/pivot, or move to rigged approach. Add automated bbox/baseline validation. | CONFIRMED |
| **F-02** | **High** | Pose registration/scale not normalized across idle/walk/other poses: idle 319×223 bottom 268; walk 325–336×235–247 bottom 259–268; sleep 300×229; roar 322×268 top clipped; x-centre drifts 179.5–184.5; walk ~7% taller than idle. No per-pose offset/pivot metadata; stage anchored at canvas top-left. | CONFIRMED: measurements in §6.1; `sprite-dragon-renderer.js:145-153,174-190`; `movement-engine.js:51-64`. | Jitter/scale pops when starting/stopping walking and on any state switch; feet do not stay on a stable ground line; baked shadow drifts. | Normalize content bbox to common baseline, scale, and pivot for all ground poses; store offsets metadata in renderer; for airborne poses define anchor point separately. | CONFIRMED |
| **F-03** | **High** | The `pointer-events:auto` hit area is the whole 360×280 sprite rectangle mapped to stage (`#dragon-sprite-rig`), not the dragon silhouette. At preview 1.2× the 232×180 px box captures clicks everywhere inside it (transparent corners included); ~62% of box is transparent for idle. | OBSERVED + CONFIRMED: `dragon.css:45-54`, `sprite-dragon-renderer.js:95-113`; `elementFromPoint` at (710,485) and (502,485) inside stage returned inner `dragon-sprite-rig`; point 20 px left returned page `stage-info`. | Blocks links/buttons/text selection/scroll/drag initiation on every host page within an invisible rectangle near the dragon; contradicts README "outside the dragon silhouette passes cleanly"; serious UX harm on all sites. | Implement pixel-perfect hit testing (canvas/alpha mask, `clip-path`, layered/shape hit areas), or shrink rig hitbox to visible art with alpha lookup; at minimum narrow hit region; add automated click-through tests. | OBSERVED / CONFIRMED |
| **F-04** | **High** | Visibility handling strands `sleep` and `roar`: on hidden, scheduler clears the state timer; on visible it only restarts blink/observe/transition when `state === 'idle'`. Sleep's 16 s wake timer and roar's 1.65 s return timer are lost; roar also ignores click while stuck. | CONFIRMED code: `behaviour-scheduler.js:26-37,108-115,124-129,167-191`. | Dragon can remain asleep or frozen in roar state forever after tab switch during those states; autonomous behaviour effectively dies until drag/reload. | On visible, resume state-appropriate timers/callbacks (or drive state timeouts from a clock that pauses rather than discarding deadlines). Test tab hide/show in Chrome. | CONFIRMED (code) |
| **F-05** | **Medium** | Eyelid blink overlay is misaligned with the eye and visually ineffective; solid dark rounded rectangle, sibling of breathing-scaled `<img>`, hidden for all non-idle poses. | CONFIRMED geometry: CSS eyelid maps source x≈301–311, y≈121.8–127; idle eye pixels at x=310–313, y=116–118 (overlap sliver; no vertical overlap). OBSERVED paused mid-blink screenshot: no visible eye closure. `dragon.css:64-66,78-98`; `sprite-dragon-renderer.js:107-115`. | Core "alive" cue (blinking) does not read; looks like a stray dark smudge below eye; only active in idle. | Replace with authored closed-eye/blink frames or a rigged eyelid layer with correct pivot and shared transform hierarchy; alignment test. | CONFIRMED / OBSERVED |
| **F-06** | **Medium** | Idle `tail-sway` and `wing-idle` are no-ops in the active sprite renderer: their CSS selectors only target SVG IDs (`#dragon-tail-*`, `#dragon-wing-*`) that don't exist in sprite Shadow DOM. Yet they are registered, scheduled, listed in README, and shown active in preview status. | CONFIRMED: `dragon.css:320-359,362-386`; registry `animation-registry.js:72-101`; runtime status showed `tail-sway, wing-idle` active with only sprite DOM. | Idle companion has no tail/wing motion; docs/preview misrepresent capability; wasted channel bookkeeping; deceptive "active" status. | Provide real sprite/layered equivalents for idle tail/wing movement, or stop scheduling/mark as SVG-only; update README/status. | CONFIRMED |
| **F-07** | **Medium** | "Articulated" behaviours are whole-image CSS transforms in sprite mode: breathing scales/translates image incl. feet/shadow; `head-observe` rocks entire sprite; `sleep`/`roar` scale whole image; `fly-cycle` bob is whole image. CSS order also means `.dc-anim-walk .dc-sprite-img {animation:none}` overrides `head-observe` while walking; `dc-anim-head-observe` etc. order matters. | CONFIRMED: `dragon.css:92-181`; registry; runtime class lists showed `dc-anim-tail-sway`/`dc-anim-wing-idle`/`dc-anim-breathe` still present alongside walk/roar classes. | Movement looks like a sliding picture rather than a living body; ground contact breaks; clicking during walk/fly yields no visible acknowledgment. | Separate animation on rig parts (2.5D/rig) or bake consistent frames; clean channel/state transition contract; define per-state CSS class management explicitly. | CONFIRMED |
| **F-08** | **Medium** | Unnecessary continuous rAF loop while idle/CSS-only: `play()` always calls `_ensureRafLoop`; idle state keeps `idle-breathe`/`tail-sway`/`wing-idle` (loop=true) active forever, so loop runs at display refresh even though all active animations are CSS-only and MovementEngine returns immediately in mode idle. Also preloads all 18 PNGs (~1.16 MB) per tab on init. | CONFIRMED: `animation-controller.js:53-90,139-145,175-202`; registry loop entries; `sprite-dragon-renderer.js:70-78,130-135`; preview status active list; movement `_onFrame` early return. | Continuous per-tab CPU wakeups/battery cost, worse with many tabs; unnecessary decode/network/memory for animations rarely used. | Make rAF subscriber-driven/active-onFrame-driven; stop loop when no onFrame animations need frames (or drive idle purely CSS); lazy-load poses on first state use or use atlas; measure CPU in Chrome. | CONFIRMED (architectural), runtime cost magnitude POTENTIAL |
| **F-09** | **Medium** | Pose cycles are tied to absolute `performance.now()` (`Math.floor(now/90)` / `now/150`), not elapsed animation time; starting walk/fly begins at an arbitrary frame phase; there is no per-animation clock or reset. Registry duration metadata diverges from CSS (fly 600 ms registry vs 850 ms CSS flap; blink 240 vs 220 ms; roar 1650 vs 1600 ms). | CONFIRMED: registry `127-131,142-147`; runtime walk started at `walk_06`, fly at `fly_down`; `dragon.css:96-98,100-102,116-118`. | Inconsistent start pose, foot-cycle phase unrelated to speed; CSS bob and pose cycle drift out of phase; harder to transition/animate deliberately. | Introduce controller-managed elapsed time per animation with reset on play; align CSS durations with registry; sync walk cycle to movement distance/speed. | CONFIRMED |
| **F-10** | **Medium** | Reduced-motion / explicit pause stop the shared rAF loop, so MovementEngine freezes; if frozen during `land` (e.g., releasing drag under reduced motion) the arrival callback never fires and scheduler remains in `fly`/land mode forever until rAF resumes. Manual state transitions via preview can still enter walk/fly with movement frozen. | CONFIRMED code: `animation-controller.js:157-177`, `behaviour-scheduler.js:154-165,167-191`, `movement-engine.js:126-168`. | Broken drag/landing/paused movement under reduced-motion users; state desync. | Decouple movement completion logic from animation rAF or make landing complete immediately/snap to ground when rAF suspended; handle reduced-motion state transitions explicitly. | CONFIRMED (code) |
| **F-11** | **Medium** | Opaque light-grey matte/ground-shadow residue baked into sprites (background keying artifact): idle 2,228 light-grey opaque px (5.8% of opaque), walk_00 3,098 (7.3%), roar 933, fly_down 456; alpha strictly 0/255 in 19/20 sprites; no real translucency for shadows; airborne `fly_up`/`fly_down` also contain light strip near bottom y≈248; pale halo along silhouette. | CONFIRMED measurements; OBSERVED as light streak under feet on dark preview screenshot and visible pale rim. | On dark sites the sprite looks like a cheap cutout with a glowing grey bar; shadow cannot be separated or themed; broken immersion. | Regenerate/clean assets with proper alpha matting and separate soft CSS/box shadow (not baked); validate against both #000/#0f1218 and #fff/#f3f4f6 backgrounds; remove airborne shadow. | CONFIRMED / OBSERVED |
| **F-12** | **Medium** | Style/rendering mismatch: sprites are painterly high-colour rasters (2,000–6,700 unique RGB) with hard alpha, yet rendered at non-integer downscale (360→232 CSS px in preview at 1.2× / 220 at 1×) with `image-rendering: pixelated`/`crisp-edges`, while docs promise crisp 64-bit pixel art with 1px outlines/no gradients. | CONFIRMED: colour counts; `dragon.css:68-76`; `sprite-dragon-renderer.js:206-212`; `SPRITE_SPEC.md:11-23`. | Uneven pixel dropping/jaggy shimmer in animation, soft painted texture treated as pixel art; unclear visual identity; wasted detail at 100–130 px target. | Decide visual style; if illustration, use smooth scaling/high-DPI sizing (`image-rendering:auto`, render at target px/2x) or deliver true limited-palette pixel art with pixel-perfect scaling. | CONFIRMED |
| **F-13** | **Medium** | Real Chrome extension behavior unverified; CSS is `fetch()`-ed from `chrome-extension://` at mount and injected as `<style>`; failure only logs and aborts. Existing `BATCH_1_AUDIT.md` left `chrome://extensions` load PENDING. | CONFIRMED code: `sprite-dragon-renderer.js:76-77,137-143`; `content-script.js:57-59`; `BATCH_1_AUDIT.md:91-97`. | Unknown whether content script injects/mounts cleanly on real pages, under strict CSP, on chrome:// vs http(s), with web_accessible_resources; risk of total feature failure on hardened sites / Chrome updates. | Load unpacked in Chrome; test on real popular sites incl. strict-CSP (GitHub, Google, YouTube, banking-style page), file:// negative, SPA navigation, tab hide/show, reduced-motion OS setting; consider `<link rel="stylesheet">` or CSS in manifest `css` array / constructable stylesheet; add fallback and clear error UI. | POTENTIAL / UNKNOWN (extension runtime) |
| **F-14** | **Medium** | `tairn_roar.png` is clipped at the top: 10 opaque pixels on row y=0; no transparent margin; roar content bbox 322×268 vs idle 319×223, making roar silhouette jump and wing tip potentially cut. | CONFIRMED asset measurement; roar screenshot observed. | Visible clipping/awkward framing in key action animation. | Re-crop/re-render roar with margin or normalize asset canvas; validate bbox margins programmatically. | CONFIRMED |
| **F-15** | **Medium** | Documentation drift: README advertises 4-frame walk via `tairn_walk.png`/`tairn_walk_2.png` (orphaned), "4-frame wingbeat" (3 unique images, repeated mid), "aligned eyelid"; CONTEXT lists old capabilities; SPRITE_SPEC planned frame sets not implemented; BATCH_1_AUDIT describes emerald SVG eye superseded by amber; SVG preview "Articulated Parts" hint still says SVG when sprite mode active. | CONFIRMED: `README.md:9-14,42-52`, `CONTEXT.md:15-27`, `SPRITE_SPEC.md:27-73`, `BATCH_1_AUDIT.md:17-30`, `preview/index.html:67-71`. | Misleads future contributors/AI (including this handover audience); hides real state (e.g., 12-frame walk, no tail/wing idle sprite animation, blink broken). | Single source of truth: update docs after stabilizing; generate animation table from registry/assets; mark SVG alt legacy. | CONFIRMED |
| **F-16** | **Medium** | Unused / orphaned resources and code in production path: `tairn_walk.png`, `tairn_walk_2.png` (~150 KB) unreferenced by code; `src/core/dragon-renderer.js` (5.4 KB) loaded in every page via manifest though content script only instantiates SpriteDragonRenderer; `dragon.svg` (14 KB) + its ~250 lines of SVG CSS shipped/web-accessible; manifest also exposes all sprites/css to every web page. | CONFIRMED: manifest `20-30,34-47`; grep of references: walk PNGs only in README; `DragonRenderer` only in preview; CSS selectors for SVG IDs in `dragon.css:186-429`. | Slightly larger injection/parse per page, dead maintenance surface, extra web-accessible fingerprint surface, confusing docs/assets. | Remove `dragon-renderer.js` + `dragon.svg` from manifest/content script (keep as preview-only files or move to experiments); delete/archive orphan sprites; scope web_accessible_resources minimally. Do only when ready to change code. | CONFIRMED |
| **F-17** | **Medium** | Behaviour edge cases: after `_idleCycles >= 4`, walk roll is shadowed by sleep/fly (walk only occurs during first 4 transitions until a sleep resets counter); state timers for roar/sleep not restored on visibility; click while walk/fly has no visible feedback; double-click triggers two click actions then roar; `triggerRoar` can fire during drag leaving inconsistent state; no pointercancel/touch-action for drag. | CONFIRMED code: `behaviour-scheduler.js:171-190,137-145,159-165`; `interaction-controller.js:36-107`; `dragon.css` has no `touch-action`. | Unpredictable/skewed autonomy; interaction edge glitches especially touch/pen; reduced feedback. | Rework scheduler transition table/weights deliberately; explicit input state machine for drag/dblclick; add touch-action:none on rig, pointercancel, capture release; test interaction matrix. | CONFIRMED (code) / some edge behaviors POTENTIAL |
| **F-18** | **Medium** | Product/UX gaps in extension surface: no popup/options/action/background; no way to disable/pause/settings from browser UI; storage only reads `dragonScale` once and no extension code writes it; no persistence of position/enabled state; content script on every http(s) immediately shows dragon; open shadow root + data attributes make extension easily detectable; near-max z-index 2147483640 may fight high-z sites and overlay is outside fullscreen element (likely invisible in fullscreen). | CONFIRMED manifest/files/storage usage; fullscreen & z-index conflict POTENTIAL/UNKNOWN. | Users cannot control/disable companion without removing extension; scale setting non-functional in extension; potential conflicts with page overlays/fullscreen; privacy/detection concerns. | Add minimal popup/options (enable, scale, autonomous toggle, sleep/wake, roar, maybe per-site disable), persist settings, use closed shadow root if detection is a concern, consider max z-index handling/fullscreen strategy. | CONFIRMED (gaps) / POTENTIAL (conflicts) |
| **F-19** | **Medium / design** | Current character assets contradict the new creative brief and existing docs: amber not emerald; no oversized head; long neck; big spiked mace tail (not tapered); heavy spikes; fierce/menacing not approachable; not readable at 100–130 px target with same impact. | CONFIRMED pixel/visual audit §5. | Even flawless animation engine would render the wrong character concept; asset work could be wasted; IP ambiguity (Tairn/Fourth Wing). | Resolve direction (character identity, eye colour, tail, proportions, style, IP) before bulk asset generation or renderer experiments; produce one approved master reference at target render size on light/dark. | CONFIRMED |
| **F-20** | **Low** | Movement/bounds minor issues: initial corner uses bottom-right 24/16 px while MovementEngine bounds expects ground y = vh - height - 14 and maxX = vw - width - 12 → initial x is 12 px left of maxX and y 2 px above groundY until first walk snaps y; bounds include transparent canvas; changing scale via `setScale` updates width but does not reposition until resize/move; drag clamps to stage bounds (transparent margin included). | CONFIRMED: `sprite-dragon-renderer.js:185-190,201-212`; `movement-engine.js:51-64,102-107,109-118`. | Minor initial jump, off-by-small positioning, perceived inconsistent margins; scale change can leave dragon partly offscreen. | Use single source of truth for layout bounds based on visible-art anchor; reposition on scale change; expose tight art bbox. | CONFIRMED |
| **F-21** | **Low** | Preview harness rough edges: `setInterval(refreshStatus,500)` never cleared; saved `dragonScale` written to localStorage but never loaded (always starts 1.2); preview text still references old channels/articulated SVG parts; `DragonRenderer` alt lacks pose/facing/sleep/walk/roar visuals (walk/sleep/roar do nothing visually in SVG mode, fly only flutters wings via CSS); no automated smoke test. | CONFIRMED: `preview/preview.js:15-18,94-104,200-215,215`; `preview/index.html:67-91`; `dragon-renderer.js` lacks `setPose`/`setFacing`; CSS SVG rules only idle/blink/tail/wing/head. | Developer confusion; preview not reflecting real storage; SVG comparison mode misleading for new states; minor resource leak in dev page. | Clean preview as part of Phase 1: load saved scale, clear interval on unload, update labels, clearly mark SVG alt legacy/unsupported states, add smoke test. | CONFIRMED |
| **F-22** | **Low** | Accessibility gaps: visual-only companion, `alt="Tairn dragon companion"` on img, but no keyboard interaction, no focusable control, no reduced-motion awareness of manual triggers in preview, no screen-reader status (probably appropriate for decorative overlay, but there is no user control to hide). | CONFIRMED code. | Cannot be operated/disabled by keyboard/AT users; reduced-motion users still get static overlay blocking clicks in rectangle. | Provide controls in popup, respect reduced-motion by default (show static or hide), ensure it doesn't trap focus/click; consider `aria-hidden` on purely decorative overlay or accessible toggle. | CONFIRMED |
| **F-23** | **Low** | No tests/build/lint/CI; plain IIFE concatenation order dependency in manifest/preview; no type checking; no asset validation; `destroy()` never called by extension (acceptable for page lifetime) but partial cleanup paths exist; init failure resets flag. | CONFIRMED repo contents & code. | Regressions likely (already evident in docs/assets); fragile ordering; no automated quality gate. | Add lightweight validation scripts (node syntax check, asset bbox/baseline validator, preview smoke test via Playwright/Puppeteer, manifest check) before bigger changes. | CONFIRMED |

### 11.3 Additional detail on the highest-impact technical findings

**F-01/F-02 numeric summary (source px in 360×280 canvas; render factor 0.644 at preview stage width 232, CSS px):**

| Pose | Height | Bottom (baseline) | Top | Rendered baseline difference vs idle | Rendered height at 232-wide stage |
|---|---|---|---|---|---|
| idle | 223 | 268 | 45 | 0 | 143.7 px |
| walk frames (range) | 235–247 | 259–268 | 17–27 | −5.8 px to 0 | 151.4–159.2 px |
| fly_up | 216 | 248 | 32 | −12.9 px | 139.2 px |
| fly_mid | 107 | 193 | 86 | −48.3 px | 69.0 px |
| fly_down | 217 | 248 | 31 | −12.9 px | 139.8 px |
| sleep | 229 | 268 | 39 | 0 | 147.6 px |
| roar | 268 | 268 | 0 | 0 (but top clipped) | 172.7 px (taller than canvas-mapped ~180 stage; content nearly fills) |

At default scale 1.0 stage width 220 px (factor 0.611): fly_mid vs fly_down vertical anchor jump = 55 × 0.611 ≈ 33.6 CSS px; walk height difference vs idle ≈ +7–15 CSS px; baseline drift walk up to 5.5 CSS px. At 1.2× preview multiply by ~1.07 again for the 232 stage. These are geometry facts, not perceptual guesses.

**F-03 click-through test result:** Stage rect at idle: `{x:490, y:476, w:232, h:180.44}`; point (710,485) (top-right transparent corner) and (502,485) (top-left transparent corner) both hit `#dragon-sprite-rig` inside the shadow root; point (470,566) 20 px left hit the host page's `.stage-info` element. Host CSS `pointer-events:none`, rig CSS `pointer-events:auto`, image `pointer-events:none` but child of rig so hit area = rig box (inline element? rig is block div width 100% height from img). The rig rectangle is the CSS box of the `<img>` (360:280 aspect), predicable and unavoidable without hit-testing changes.

**F-08 CPU/performance note:** At idle the controller keeps rAF scheduled every frame for the lifetime of the page because `_activeByChannel` contains loops with `onFrame` undefined (CSS-only) plus the MovementEngine frame subscriber. The callback does small JS work (iterates 3 definitions + subscriber returns early) and schedule/reschedule — low absolute cost per tab but prevents the browser from idling and adds up across many tabs; also `document.hidden` pauses it correctly. Combine with 18-image preload per tab (~1.16 MB extension reads + decode when displayed) and `will-change: transform` on two elements (persistent layers) + `drop-shadow` filter on animated img. Recommend measuring with Chrome performance tools after refactor; current test did not load as an extension so per-tab real cost on heavy sites unmeasured.

**F-13 extension risk note:** Because `manifest.json` content scripts don't include CSS and runtime `fetch(chrome.runtime.getURL(...))` is used, any failure of that fetch (CSP, extension context invalidation, missing web-accessible resource rule) aborts initialization entirely; the catch only logs. Also `chrome.runtime.getURL` for sprites relies on `web_accessible_resources` `src/assets/sprites/*.png` + `walk/*.png`; glob matching verified present for listed patterns. Chrome's content script `fetch` of extension URLs generally works, but strict-CSP pages are common enough that this must be tested in real Chrome, not only preview. (Preview server responses are not CSP restricted.)

---

## 12. Existing Functionality Status

Status labels as requested: **Working and verified** / **Implemented but not visually verified** / **Partially implemented** / **Broken** / **Not implemented** / **Unknown**.

| Feature | Status | Relevant files | Evidence | Notes |
|---|---|---|---|---|
| Dragon rendering (active PNG sprite in Shadow DOM) | Working and verified (preview only) | `sprite-dragon-renderer.js`, `dragon.css`, `tairn_idle.png` | OBSERVED idle/walk/roar/sleep screenshots in preview; shadow DOM host/rig/img present; 0 console errors | Real unpacked-extension injection on live pages is **Unknown** (never loaded in Chrome during audit; prior audit PENDING). Art/matte/scale defects still apply despite rendering working. |
| Idle animation | Partially implemented | `animation-registry.js:53-61,73-111`, `dragon.css:92-148`, `tairn_idle.png` | CONFIRMED computed `dc-sprite-breathe` running; OBSERVED idle screenshots; code/CSS analysis for other channels | Breathing is whole-image scale/translate; `tail-sway`/`wing-idle` are no-ops in sprite mode; `head-observe` rocks whole sprite; `eye-blink` misaligned/ineffective; not watched as full motion playback. |
| Walking | Partially implemented | `tairn_walk_00..11.png`, `animation-registry.js:113-132`, `movement-engine.js:66-73,126-146` | CONFIRMED 12-frame pose sequence advanced at ~90 ms in runtime sampling; OBSERVED walk screenshot (`walk_03`) and leg zoom crop; geometry measured | Movement/facing/mirroring works in preview; registration/scale pops and baseline drift; arbitrary start phase; no foot-speed sync; motion smoothness not visually recorded end-to-end. |
| Running | Not implemented | — | No state/animation/speed in code (only walk 68 px/s, fly 165 px/s) | Not in roadmap explicitly; could be a `wing`/gallop variant later. |
| Wing movement | Partially implemented | `tairn_fly_up/mid/down.png`, `animation-registry.js:134-148`, `dragon.css:100-102,129-136,361-412`, `dragon.svg` alt | CONFIRMED fly pose sequence sampled (`down→mid→up→mid`); OBSERVED fly pose images static; geometry measured; SVG alt `wing-flap` CSS only applies in alt renderer | Sprite wing movement is 3-pose swap with massive geometry jumps + whole-image bob; idle wing movement no-op in sprite mode; no takeoff/landing wing frames; SVG wing flap exists but alt renderer only. |
| Tail movement | Not implemented (active sprite renderer) | `tail-sway` in registry/CSS (SVG-only selectors) | CONFIRMED CSS selectors only target `#dragon-tail-base/mid/tip` in SVG; sprite DOM has none; runtime list shows `tail-sway` "active" nonetheless | Legacy SVG alt has 3-segment CSS tail sway (not runtime tested in alt). No sprite/rigged tail motion exists. |
| Mouse interaction (click/double-click/drag) | Partially implemented | `interaction-controller.js`, `behaviour-scheduler.js:137-165`, `movement-engine.js:97-107` | CONFIRMED code; OBSERVED click hit area via `elementFromPoint` at transparent corners; drag/click/dblclick not manually exercised in browser | Click wakes sleeping or plays blink/observe (ineffective visually in many states); dblclick triggers roar; drag pickup/release glides/lands; known hitbox blocking, reduced-motion landing freeze, no pointercancel/touch-action, double-click triggers two clicks first. |
| Fire roar | Working (functional) / Partially visually acceptable | `tairn_roar.png`, `animation-registry.js:165-178`, `dragon.css:116-118,168-181`, `behaviour-scheduler.js:119-135` | OBSERVED roar screenshot (fire visible, dragon scaled); CONFIRMED timer/state code; asset top-clipped at y=0 | Single static roar pose + whole-image scale pulse; no multi-frame animation; top-clipped wing pixels; hidden-tab stuck-state bug; double-click sequence. |
| Sleep | Working and verified (pose/transition via preview) | `tairn_sleep.png`, `animation-registry.js:150-163`, `dragon.css:112-114,159-166`, `behaviour-scheduler.js:102-117` | OBSERVED sleep screenshot; CONFIRMED CSS scale loop and 16 s timer; click-wake code | Single curled pose with 5 s whole-image scaleY breathing; no 3-frame inhale/exhale; visibility bug strands sleep; not watched as motion. |
| Fly / flight | Partially implemented | `tairn_fly_*.png`, `animation-registry.js:134-148`, `movement-engine.js:75-90,148-167`, `behaviour-scheduler.js:82-100` | CONFIRMED runtime pose sampling; geometry; OBSERVED static fly pose images | Movement trajectory works (flyTo + land); animation severely pops; no takeoff pose, landing reuses fly frames; CSS bob conflicts; not visually watched as full flight. |
| Drag & drop repositioning | Implemented but not visually verified | `interaction-controller.js:40-93`, `behaviour-scheduler.js:147-165`, `movement-engine.js:97-107` | CONFIRMED code path (pointer capture, 6 px threshold, fly-cycle while held, land on release) | Runtime feel untested; reduced-motion/pause stall landing; edge cases dblclick during drag, pointercancel, touch. |
| Behaviour scheduler (autonomous states) | Partially implemented | `behaviour-scheduler.js` | OBSERVED dragon moved autonomously during preview wait (stage moved from ~641 to 343 facing left), state log cycled Idle/Walk/Roar etc.; CONFIRMED code logic; runtime sampled walk/fly via buttons | State machine runs; lifecycle/timer bugs (hidden tab), probability quirk (walk shadowed after idleCycles≥4), no transitions/blending/landing anim; not observed through a full multi-minute autonomous session. |
| Storage | Partially implemented | `shared-storage.js`, `content-script.js:13-14`, `preview.js:200-206` | CONFIRMED code; preview writes localStorage; content script reads chrome.storage `dragonScale`; no writer in extension | Effectively only a future scale hook; no settings/position/state persistence; no remove/error API. |
| Browser integration (MV3 extension) | Unknown | `manifest.json`, `content-script.js`, core modules | CONFIRMED valid manifest + static checks; **never loaded in real Chrome**; CSS fetch at runtime unverified under page CSP | No background/popup/options/action; no page-level verification of injection, click-through on real sites, CSP, SPA/fullscreen, tab lifecycle. Prior Batch 1 audit left interactive Chrome check `PENDING`. |
| Preview environment | Working and verified | `preview/index.html`, `preview.css`, `preview.js` | OBSERVED boot in Chromium with 0 console errors; controls, state buttons, animation buttons, theme toggle, scale slider, part list, status log, renderer toggle present; screenshots captured of idle dark/light, walk, roar, sleep | Preview-only rough edges: saved scale not reloaded, interval not cleared, stale labels, SVG alt lacks new states, no automated smoke test. |
| Reduced motion / visibility lifecycle | Partially implemented | `animation-controller.js`, `behaviour-scheduler.js`, `dragon.css` | CONFIRMED code; CSS media query/classes present; preview reduced-motion checkbox wired | Pauses CSS/rAF and suppresses autonomous/ambient timers, but stalls movement/landing callbacks; hidden-tab timer clearing strands sleep/roar. |
| Perching on DOM elements | Not implemented | — | Only in `CONTEXT.md:34` roadmap and `SPRITE_SPEC.md` perch art plan | No hit-testing/positioning against page elements. |
| Extension popup/options/toolbar action | Not implemented | — | No manifest `action`/`options_page`/popup files | Users cannot configure/disable from UI. |
| Sound / voice / dialogue | Not implemented | — | No audio assets or code | Not documented as required; unknown if desired. |

---

## 13. Development History and Existing Decisions

Git history is available and was inspected (`git log --stat --all`, `git show` on key commits). Working tree was clean at audit start (`git status --porcelain` empty).

### 13.1 Commit history (chronological, `main`)

| Commit | Date (author date) | Message | What changed / milestone |
|---|---|---|---|
| `9114296` | 2026-12-25 | Batch 1: SVG dragon companion foundation and audit | Initial foundation: MV3 manifest, Shadow DOM SVG renderer, layered emerald-eyed dragon SVG, channel-based AnimationRegistry/Controller, basic BehaviourScheduler, MovementEngine stub, InteractionController stub, SharedStorage, preview app, README, `BATCH_1_AUDIT.md`, icons. |
| `b08eefc` (branch `exp/pixel-tairn`, not on main) | 2026-12-25 | Prototype 64x52 pixel-art Tairn renderer on exp/pixel-tairn | Experimental procedural ASCII-matrix pixel-art `<canvas>` renderer (`PixelDragonRenderer`, `src/assets/tairn-pixel-art.js` with palettes incl. amber/emerald), manifest/preview/animation changes. Per `CONTEXT.md:8` concluded hand-coded ASCII matrices lacked visual fidelity vs illustrated pixel sprites; archived, not merged. |
| `c736eff` | 2026-12-25 | Upgrade SVG rig to Tairn Morningstartail design and resolve Batch 1 audit items | Rewrote `dragon.svg` (amber-gold eye replacing emerald, Morningstartail mace, grounded dorsal spines, curved talons, nested `#dragon-neck-head` under `#dragon-torso`); added `head-observe` to registry/scheduler; CSS updates (incl. SVG head observe, eye styles). Addressed Batch 1 audit recommendations. |
| `6bcb5d1` | 2026-12-25 | Switch default renderer to Tairn PNG sprite (SpriteDragonRenderer) | Added first PNG `tairn_idle.png`; new `sprite-dragon-renderer.js`; content script switched to sprite renderer; manifest adds sprite renderer script + web-accessible resources; preview adds renderer toggle/sprite styles/eyelid. |
| `9729265` | 2026-12-25 | Batch 2: Multi-pose Tairn PNG sprites, walking, flight, sleep, roar, and drag-drop behaviours | Added `tairn_walk.png`, `tairn_fly_up/down`, `tairn_sleep`, `tairn_roar`; expanded scheduler to full idle/walk/fly/sleep/roar/drag state machine with timers; MovementEngine grew walk/fly/land/drag; InteractionController grew pointer drag/click/dblclick; registry grew pose/locomotion animations; CSS animation states expanded; content-script wiring. |
| `772c59d` | 2026-12-30 | Add CONTEXT.md documenting project vision, decisions, and roadmap | Added `CONTEXT.md`: vision, evolution (Batch 1 → pixel experiment → Batch 2 sprites), capabilities, branch notes, Batch 3+ roadmap (DOM perching, popup UI, richer frames, Chrome QA). |
| `d9b6b85` | 2027-01-02 | Phase 3: Normalize 8 sprites to 360x280 baseline, add 4-frame walk/fly cycles, sync README | Normalized 8 root sprites (idle/walk/walk_2/fly_up/fly_down/sleep/roar and added fly_mid) to 360×280; walk cycle then was 4-step `idle→walk→idle→walk_2`; fly 4-step `up→mid→down→mid`; README rewritten; registry/css updates. *(Normalization evidently only fitted canvas to 360×280; content bboxes remain inconsistent as measured.)* |
| `65ef6f8` (HEAD) | 2027-01-02 | Add 12-frame Tairn walk cycle sliced from user sprite sheet | Added `src/assets/sprites/walk/tairn_walk_00..11.png`; registry walk-cycle switched to 12 frames at 90 ms (`durationMs` 1080); removed CSS walk bob (`animation:none`); default poses updated; added `SPRITE_SPEC.md` (style/continuity spec, planned frame plan, prompt template); manifest adds `walk/*.png` web-accessible; README updated but now partially stale (still lists old walk files). |

**Branches:** `main` is the active line; `exp/pixel-tairn` points at `b08eefc` (one commit atop Batch 1) and is archived/not merged. No other branches or tags. Working tree clean before audit; nothing modified except this document.

### 13.2 Documented architectural decisions (evidence-backed)

1. **MV3 + Shadow DOM isolated overlay with minimal permissions** (`README.md`, `CONTEXT.md`, `manifest.json`, Batch 1 commit). Rationale documented as CSS isolation/no page interference; `storage` only permission. This is a sensible foundational decision; keep unless a strong reason emerges (e.g., CSP/fetch issues).
2. **Modular plain-JS runtime with channel-based AnimationRegistry/AnimationController and shared rAF** (Batch 1 README/audit). Allows concurrent animation channels and easy preview injection with no build step. Reasonable; limitations surfaced (CSS class coupling, rAF idle cost, absolute-time frame logic).
3. **Layered articulated SVG rig initially** (`dragon.svg` with 25 articulated IDs; CSS transform-origin animation). Not abandoned architecturally — kept as preview alt `DragonRenderer` — but **superseded as default** by PNG sprites in `6bcb5d1`. Batch 1 audit's recommendations were largely applied in `c736eff`.
4. **Procedural ASCII pixel-art canvas experiment abandoned** (branch `exp/pixel-tairn`; `CONTEXT.md:8` explicitly records conclusion: hand-coded ASCII matrices lacked visual fidelity compared to illustrated pixel sprites). Evidence for "why": low-resolution hand-authored character matrix limited fidelity. Do not revive that exact ASCII-matrix approach without new evidence; a different pixel-art pipeline (hand-painted or generated pixel frames from a master) is not ruled out by this decision.
5. **Pivot to raster PNG "pixel-art" sprites as default renderer** (`6bcb5d1`, `9729265`, `d9b6b85`, `65ef6f8`; `CONTEXT.md:9-11`). Stated rationale: illustrated sprites looked better than procedural pixel matrices. Note: the delivered assets are not actually crisp pixel art (high colour counts/painterly); the pivot rationale conflated "illustrated raster" with "pixel art". Current dissatisfaction with 2D sprites is the direct consequence of this path.
6. **Single-pose images + whole-image CSS transforms for secondary motion** (idle breathe, head observe, sleep, roar pulse, blink overlay) emerged in `9729265`/`d9b6b85` rather than multi-frame sprites. No documented rationale for choosing single pose over multi-frame; likely pragmatic asset availability (not documented — inferred).
7. **12-frame walk cycle sliced from user-provided sheet** (`65ef6f8`, `SPRITE_SPEC.md`). Replaced 4-step walk repeat; README not fully synced. `SPRITE_SPEC.md` codifies a continuity-locked generation plan (reference image, uniform cell, baseline ~95%, palette/anatomy lock, specific frame counts & prompts) but the actual assets do not follow it.
8. **Keep SVG alt in repo for preview comparison** (`CONTEXT.md:11`, `preview/index.html` renderer toggle). It is loaded in the extension manifest unnecessarily (likely oversight from earlier era).
9. **Preview/inspector as primary QA environment** (`README.md` testing instructions, Batch 1 audit evidence) because real Chrome extension loading was never completed (PENDING). This is a major process debt: the project has optimized around a preview that cannot catch extension-only issues (CSP, injection, real click interference, storage, multi-tab, extension lifecycle).

### 13.3 Previous approaches / abandoned items

- **Procedural ASCII pixel-art canvas renderer** (`exp/pixel-tairn`) — abandoned with documented reason (low fidelity).
- **Emerald-eyed simplified SVG dragon design** (Batch 1 initial) — replaced by Tairn Morningstartail amber-eyed SVG in `c736eff`; interestingly the new brief asks for emerald eyes again (direction circle).
- **4-step walk cycle using `idle`/`walk`/`walk_2`** — replaced by 12 sliced walk frames in `65ef6f8`; old `tairn_walk.png`/`_2.png` left orphaned.
- **Walk CSS bob (`dc-sprite-walk-bob`)** — removed (`animation:none`) when 12-frame walk added; keyframes remain dead in `dragon.css:150-157`.
- **Original Batch 1 emerald SVG eye + old anatomy** — superseded; `BATCH_1_AUDIT.md` partially stale.

### 13.4 Existing experiments / known problems / workarounds / technical debt

- Preview renderer toggle PNG vs SVG is an experiment kept in main preview.
- Workarounds embedded in code: runtime CSS fetch (instead of manifest CSS) to support shadow DOM; `svgEl` alias in SpriteDragonRenderer for `InteractionController` compatibility; `setPose` no-op in SVG renderer guarded by `typeof`; `basePath` option in sprite renderer for preview relative URLs; `SharedStorage` localStorage fallback for preview; reduced-motion override setter for preview checkbox.
- Known problems documented in repo: Batch 1 audit items mostly fixed for SVG; but Batch 2+ problems are **not** documented in repo (this audit is the first systematic capture of sprite alignment/fly/blink/hitbox/visibility issues).
- Technical debt: asset pipeline without validation; tests absent; docs drift; dead assets/code; unwritten creative direction shift; extension verification debt; performance (rAF/preload/will-change/drop-shadow) unmeasured.

### 13.5 Decisions that should not be reversed without a clear reason

- Shadow DOM isolated overlay + minimal `storage` permission + no page-world global pollution — good security/isolation hygiene; keep.
- Registry/controller/movement/scheduler separation and preview harness — keep the boundaries while replacing internals.
- Preview as a fast test bed — keep, but add real-Chrome verification (do not rely on preview alone).
- No runtime build step (plain JS) — optional to keep; introducing a bundler is a trade-off, not required for a small extension; avoid adding heavy frameworks without need.
- Do not revive the exact procedural ASCII-matrix pixel-art method (documented failure), and do not continue pose-by-pose independent sprite generation without continuity locks (empirically failed).

---

## 14. Key Risks and Technical Debt

| Risk / debt | Severity | Explanation | Early warning / mitigation |
|---|---|---|---|
| **Creative-direction ambiguity / IP reference conflict** | High | Repo is "Tairn (Fourth Wing)" with amber eyes/mace tail; new brief asks for a different-looking emerald-eyed, compact, approachable phoenix? (dragon) companion. Continuing asset work before resolving risks building the wrong character and possible IP/trademark issues if named/likened to Tairn. | Resolve §16 questions; create one approved original character sheet naming the character independently; avoid direct copyrighted reference in shipped product if commercial. |
| **Sprite/animation quality ceiling** | High | Full-frame pose swaps + whole-image CSS cannot deliver expressive articulation; current frame registration makes even simple cycles pop. User has already lost confidence in current sprite animations. | Run Phase 3 experiments after fixing quick wins; don't mass-produce more sprites with old pipeline. |
| **Extension never verified in real Chrome** | High | All runtime confidence comes from preview (localhost, no CSP, no extension APIs). CSS fetch, injection, click pass-through, storage, extension lifecycle, and MV3 behavior are unproven. | Phase 1: load unpacked in Chrome on representative sites; add a small manual QA checklist + screenshot evidence; test strict CSP. |
| **Unexplained/misleading "works" signals** | Medium | README/preview say tail-sway/wing-idle/blink/walk cycle work when some are no-ops/misaligned; preview status lists SVG-only channels active. | Truthful status derived from renderer capability; remove no-op registered animations or implement them; update docs. |
| **Click interception over webpages** | High (UX) | Invisible 232×180 rectangle eats clicks; could break page buttons/links/forms on every site, and users may blame websites. | Pixel-accurate hit test or smaller hit area; test click pass-through on real sites with buttons under/around dragon. |
| **Lifecycle/state bugs** | Medium | Hidden tab strands sleep/roar; reduced-motion/pause stalls landing; timers cleared not restored; state desync on dblclick/drag. | Deterministic state machine + explicit timer/clock management; automated tests with fake timers; Chrome tab-switch testing. |
| **Performance/battery on every tab** | Medium | Continuous rAF at idle, 18-image preload (~1.16 MB) per tab, `will-change`, animated drop-shadow; per-tab cost unmeasured; WebGL would raise this significantly. | Measure CPU/memory in real Chrome; refactor rAF to on-demand; lazy load; keep rendering lightweight across tabs. |
| **Asset hygiene/matte/shadow/format** | Medium | Light halo/shadow visible on dark sites, binary alpha, high-colour "pixel art", mismatched sizes, clipped roar, orphan files; generation provenance awkward (walk sheet from user, reference image outside repo, likely AI-generated poses). | Establish asset intake checklist/validator (alpha matte, bbox, baseline, margins, palette, target render size light/dark); store source masters; document licences/provenance. |
| **No automated tests/build checks** | Medium | Regressions already in docs/assets; plain JS syntax check is minimal; no CI. | Add Node/Python validation scripts + Playwright preview smoke test; run before commits. |
| **Product surface gaps** | Medium | No popup/options/action/background; no enable/disable/scale/settings; extension invisible and unconfigurable; no persistence. | Batch 3 roadmap popup/options; minimal enable/scale/autonomous toggle + chrome.storage wiring; verify storage tests. |
| **Privacy/detectability / page conflicts** | Low–Medium | Open shadow root, data attributes, web-accessible resources expose extension to pages; z-index 2147483640 could conflict with site overlays; fixed overlay not visible in fullscreen elements. | Decide privacy posture; consider closed shadow root; minimal exposed resources; test fullscreen/high-z pages; document known limitations. |
| **Documentation as false source of truth** | Medium | Multiple docs disagree with code; future AI/developer could repeat mistakes. | Update README/CONTEXT/BATCH audit/SPRITE_SPEC after Phase 1; one canonical architecture doc + generated animation table. |

---

## 15. Recommended Phased Roadmap

> Backward-looking audit only; **do not start implementing from this audit**. The following is an incremental, reversible plan that avoids an immediate rewrite. Each phase is gated by acceptance criteria and can be paused. Early phases should not alter production assets beyond clearly scoped fixes.

### Phase 1 — Stabilise and Understand (1–3 short iterations)

**Objective:** Establish ground truth, make the current baseline trustworthy and non-harmful, verify real extension behavior, and remove misleading/dead surfaces before creative investment.

**Tasks:**
1. Load the current `main` unpacked in real Chrome (`chrome://extensions` → Load unpacked); test on `https://example.com` and 3–5 representative real sites (including a strict-CSP site, a site with high z-index overlays, a WebGL/canvas-heavy site, a long-scroll page, a SPA). Record console errors, whether CSS/sprites load, click-through, storage, tab hide/show, reduced-motion OS setting, drag/click/dblclick.
2. Fix/guard the obvious functional defects without redesigning: visibility timer restore for sleep/roar; reduced-motion/pause landing freeze; initial corner/bounds consistency; remove stale `dc-sprite-walk-bob`, or clearly mark dead.
3. Change the sprite hit area so transparent regions pass clicks (alpha hit test or reduced hit area) — at minimum verify and document scope; this is a UX blocker for any user testing.
4. Decide the character/creative direction and IP stance; write a one-page canonical brief: identity/name, eye colour, silhouette/tail, height target, style (pixel art vs illustration), whether it is still "Tairn". Freeze old docs as historical or update them.
5. Clean repo hygiene (as separate, reversible changes): archive orphan `tairn_walk.png`/`tairn_walk_2.png`; move/remove unused SVG renderer from manifest/content script injection (keep preview-only); align README/CONTEXT/SPRITE_SPEC status with reality; note known issues.
6. Add minimal validation scripts (syntax check, manifest/ref check, sprite bbox/baseline/alpha report, preview smoke test) to give every later step a quality gate.

**Dependencies:** None (can start immediately). Creative direction decision is needed before Phase 2, not for parts 1–3/6.

**Expected result:** A verified, non-click-blocking, lifecycle-safe baseline; agreed product/character brief; trustworthy docs and repeatable checks.

**Risks:** Direction decision drags; fixes to current sprites may feel like polishing a doomed approach (keep fixes small/reversible; do not over-invest in old art); testing on live sites uncovers CSP/extension issues requiring manifest redesign (that's exactly what we want to learn early).

**Acceptance criteria:**
- Current extension loads and renders in real Chrome on at least 5 representative http(s) pages; results documented (pass/fail/notes).
- No page click blocking in transparent area (verified by clicking a test button placed behind each corner of the dragon box, or equivalent elementFromPoint check on real page).
- Sleep/roar wake/return correctly after tab hide/show; drag-release under reduced motion results in landed/idle state (or explicitly defined static state), no stuck state.
- Canonical creative brief approved; README/CONTEXT status table matches code.
- Validation scripts run green and are documented in README.

### Phase 2 — Establish Character Quality (design & master asset phase)

**Objective:** Create a single, approved, consistent character master that satisfies the new brief at target render size, independent of animation technology.

**Tasks:**
1. From the approved brief, design/iterate one hero master character (side profile at minimum; consider a 3/4 head/turn if budget allows) on neutral background at 2× target resolution (e.g., target 100–130 px height → master ~400–800 px tall). Evaluate on light `#fff/#f3f4f6` and dark `#0f1218/#000` backgrounds, and at actual 100–130 px height (downscaled contact strip).
2. Check silhouette readability, emerald eye legibility, head/neck/torso/wing/leg/tail proportions, two horns, small spikes, tapered tail, approachable expression, clean matte with zero halo, no baked ground shadow (shadow to be rendered separately).
3. Freeze palette + anatomy lock sheet (like SPRITE_SPEC but matching the new brief and actual asset technology). Store source files/master layers and provenance/licence inside repo (`assets/src/` or similar, depending on chosen format).
4. Define rig-ready layer breakdown (if 2.5D candidate) or frame pipeline requirements (if 2D) or 3D modelling sheet (if 3D) from this single master, so all later assets derive from it.
5. Do not bulk-generate animation frames yet; produce only the neutral pose + blink/closed-eye + one wing/tail test pose/scrap to validate the master.

**Dependencies:** Phase 1 direction decision.

**Expected result:** One approved master character that unambiguously matches the brief; test crops at 100–130 px showing readability on light/dark; documented layer/rig spec for Phase 3.

**Risks:** Art iteration may take multiple rounds; model/AI consistency limitations; scope creep; IP concerns (resolve before naming/marketing). Keep the experiment outside production code path.

**Acceptance criteria:**
- Stakeholder approval of hero master against a checklist (charcoal+graphite, emerald eyes, oversized expressive head, short neck, compact torso, 2 backward-curving horns, bat wings with fingers/membranes, 4 clawed legs, tapered articulated tail, small dorsal spikes, approachable/intelligent expression, clean alpha/matte).
- At 100–130 px rendered height on both light and dark backgrounds, the character is identifiable and the face/eye still reads (documented screenshots).
- No matte halo/shadow residue on dark; alpha verified; source/licence/provenance recorded.

### Phase 3 — Rendering Experimentation (isolated, time-boxed spikes)

**Objective:** Determine the best rendering approach empirically before touching production, using the approved master and a written scorecard.

**Tasks:**
1. **2D baseline spike:** From the approved master, produce a small continuity-locked test set via a controlled method (same master + rig/rotation/tracing; if frame-by-frame, enforce pixel-grid/palette/baseline/size constraints): idle (2–4 frames incl. blink) + 4–6 walk frames + 3 fly frames, normalized with a validator. Measure whether 2D can reach acceptable consistency and how long it takes per animation.
2. **2.5D layered spike:** Cut/split the approved master into rig layers (head, jaw, eyes/eyelids, neck, torso, wings with finger layers, 4 legs, tail segments, spikes, shadow separate). Build a minimal preview-only prototype (new files outside production path) animating blink, gaze, breathe, head tilt, wing fold/flap, tail wave, simple walk leg cycle using CSS/Canvas2D; verify seams/lighting consistency at 100–130 px on light/dark.
3. **3D spike (optional, only if skills/assets feasible):** Low-poly rigged dragon from the master rendered via Three.js/WebGL in a separate preview page; measure bundle size, FPS, GPU/memory via browser tools, idle battery/CPU, context loss behavior, extension-compatibility concerns; alternatively explore 3D-as-authoring to bake 2D/2.5D assets.
4. Define scorecard before testing: visual consistency, expressiveness, time to add a new animation, target-size clarity on light/dark, CPU/GPU/memory, bundle bytes, extension integration risk, fallback complexity, reversibility. Record results and decide.

**Dependencies:** Phase 2 approved master and layer/frame spec.

**Expected result:** Evidence-based recommendation (2D vs 2.5D vs 3D or hybrid) with prototype artifacts kept outside production (preview/experiments folder or branch); no disruption to current extension.

**Risks:** Prototype scope creep; 3D time sink; 2.5D "paper puppet" look if layers poorly cut; subjective bias. Time-box (e.g., 1–2 weeks per spike) and compare against scorecard.

**Acceptance criteria:**
- Each tested approach has a working preview prototype and measured scorecard, reviewed against target-size light/dark screenshots.
- A documented decision memo selects the approach (possibly "2.5D now, 3D as authoring later") with rationale tied to the scorecard; existing production path remains reversible.
- The chosen approach has a defined asset pipeline and estimator for producing one new animation.

### Phase 4 — Animation Quality (foundational set only)

**Objective:** Produce a small set of high-quality, consistent, expressive foundational animations in the chosen renderer before expanding the library.

**Tasks:**
1. Implement/port the chosen rendering approach into a renderer class honoring the existing contract (`mount`, `destroy`, `setPosition`, `setScale`, `setFacing`, `getStageDimensions`, plus hit-test improvements), wired through the existing model/controller or a revised animation timeline. Keep old renderer available behind a flag until new one passes.
2. Build only these foundational states first: **idle/breathing + natural blink + subtle glance/head movement**, **walk cycle**, **sleep**, **roar**, **takeoff/fly-loop/landing**. (No new states like perch/run until these are strong.)
3. Establish motion craft rules: consistent baseline/scale/pivot, easing/anticipation/follow-through for rig (or consistent frame spacing for 2D), crossfades/transitions between states, look-at/gaze optional, ground shadow separate with soft alpha and dark/light background adaptation, proper facing mirror or asymmetrical lighting handling.
4. Add an asset/animation validator: baseline/bbox/scale normalization, alpha matte check (no light halo/shadow residue), palette/style checks for 2D frames, dimensions/atlas correctness; require passing before inclusion.
5. Build a small animation preview/test page with still frames, loops, and light/dark, 100–130 px target rendering, plus a video/GIF capture for review.

**Dependencies:** Phase 3 decision; approved source masters/layers.

**Expected result:** A coherent, appealing foundational animation set in which each state reads well at target size, transitions cleanly, and feels alive; measurable production time per new animation.

**Risks:** Animation craft iteration takes longer than asset generation; scope pressure to add more states too early; rig seams/lighting issues on 2.5D; extension performance regression. Keep foundational set frozen for review before expanding.

**Acceptance criteria:**
- Idle (with blink/glance), walk, fly (takeoff + loop + land), sleep, roar each reviewed as recorded motion at 100–130 px on light/dark; no visible pops/jitter due to registration/scale; blink visibly closes eye correctly.
- Transitions between states are smooth (no instantaneous pose teleport unless intentional); shared generator/rig continuity verified (same character proportions).
- Animation validator passes for all shipped assets; timings documented and synced with movement (walk stride vs speed, fly bob vs wingbeat).
- Baseline extension rendering performance measured in real Chrome (idle/active CPU, memory) within agreed budget (e.g., idle near-zero rAF, no runaway timers).

### Phase 5 — Behaviour and Interaction (companion personality)

**Objective:** Make the dragon feel like an intelligent, personable companion using the high-quality foundational animations, and fix interaction/state edge cases.

**Tasks:**
1. Refactor `BehaviourScheduler` into an explicit, testable state machine with a paused clock (works across visibility/background) and clean per-state enter/exit; fix timer restoration, reduced-motion behavior, transition probabilities (deliberate weights, not shadowed walk), and landing state handling.
2. Implement a small input state machine: click acknowledgment (visible reaction), double-click roar without redundant side effects, drag pickup/hold pose or wing flutter, pointercancel/touch-action, optional drop-to-perch.
3. Add personality behaviours grounded in the new expressive rig: cursor/page gaze or glance toward pointer (subtle), occasional stretch/tail flick/head tilt, perching on visible page elements if desired (with robust hit-testing/positioning against page DOM or defined limited targets), reactivity to page visibility/idle time, per-site pause/hide, user-summoned actions. Prioritize few high-quality behaviours over many shallow ones.
4. Add minimal extension controls required for usability: popup or options (enable/disable, scale, autonomous toggle, sleep/wake, summon roar, maybe per-site disable) with `chrome.storage.local` persistence and a toolbar action; ensure storage read/write is tested.
5. Accessibility: keyboard-operable controls, reduced-motion mode shows static or gentle state, no click interception in transparent areas, `aria-hidden`/label decisions, high contrast on light/dark pages.

**Dependencies:** Phase 4 animations; Phase 1 extension verification/QA harness.

**Expected result:** The companion reliably behaves, responds visibly to users, persists preferences, and has a few memorable personality moments without interfering with browsing; extension is controllable.

**Risks:** Scope creep in behaviours; page-DOM perching fragility across sites; performance cost of gaze/pointer tracking; popup/options design overhead. Keep tracking listeners passive/throttled and per-tab light.

**Acceptance criteria:**
- Documented state/transition matrix tested (unit-ish tests with fake timers + preview manual QA); no stuck states after hide/show, reduced-motion, pause, drag-release, dblclick, rapid state changes.
- Clicking the dragon gives clear visual feedback in all relevant states; clicking transparent area passes to page; drag works with mouse/touch/pen (or documented supported inputs).
- Popup/options allow enable/disable, scale, autonomous toggle with persistence verified across reloads/new tabs.
- Personality behaviours run for a 10-minute real-browsing session without console errors, noticeable perf regressions, or click interference; real Chrome QA log recorded.

### Phase 6 — Performance and Release Readiness

**Objective:** Prove the extension is lightweight, reliable, compatible, and ready for distribution (Chrome Web Store or internal).

**Tasks:**
1. Performance profiling on real pages/tabs: CPU/GPU/memory with 1 tab, 10 tabs, heavy sites; idle rAF/CPU near-zero; ImageBitmap/atlas/lazy loading optimization; canvas/WebGL render-on-demand if relevant; avoid continuous full-frame redraw; `will-change`/filter cleanup.
2. Reliability hardening: CSP-safe asset/style loading in extension (test strict CSP sites), context-loss/asset-load failure fallbacks, error logging/telemetry-free diagnostics, SPA/ext lifecycle tests, fullscreen/high-z handling documented, storage migration/versioning.
3. Cross-site QA matrix: static news/article, SPA, heavy WebGL app, strict CSP, dark/light modes, reduced-motion OS settings, zoom/DPI, small viewport (<640px), multiple monitors/scale, keyboard-only, touch device (if supported), Chrome/Chromium latest stable (and Edge if claimed).
4. Package readiness: icons quality, extension name/description/permissions justification, privacy policy if needed, store screenshots/promo assets, versioning/changelog, README/install guide, licensing/provenance for all art/audio/code, remove experimental/dead files from production build (keep experiments in branch/folder).
5. Final audit: re-run validator, smoke tests, real-Chrome checklist, document known limitations and architecture; confirm rollback path.

**Dependencies:** Phases 1–5 complete; chosen renderer productionized.

**Expected result:** Release candidate with measured performance budget compliance, broad-site compatibility, clean package, documentation, and no critical defects.

**Risks:** Late discovery of extension/CSP/perf issues from earlier technology choice; store policy/asset provenance issues; over-optimizing prematurely. Keep performance budgets set in Phase 3/4 and track each phase.

**Acceptance criteria:**
- Measured per-tab idle/active CPU, GPU, and memory within agreed budgets on reference hardware (documented numbers); no continuous rAF/GPU burn when idle/hidden.
- QA matrix signed off across key site categories and accessibility/reduced-motion cases; zero console errors attributed to extension during normal browsing.
- Production package contains only necessary files, with valid manifest, icons, permissions, store metadata, documentation, licenses/provenance; real Chrome unpacked load and a clean-profile install verified.
- All earlier acceptance criteria still pass in final regression.

---

## 16. Questions and Unknowns Requiring Further Investigation

### Creative / product direction

1. **Character identity vs brief:** Is the companion still "Tairn" from *Fourth Wing* (amber eyes, Morningstartail mace), or a new original character? Is emerald-green eye / compact approachable wyvern now the canonical design? (If it resembles a copyrighted character and is distributed publicly, IP/legal review is advisable.)
2. **Tail design:** Keep the distinctive spiked Morningstartail mace, or adopt the brief's "long tapered, articulated tail" with small spikes? (Tail is a major silhouette decision for any rendering approach.)
3. **Visual style:** Continue stylized pixel-art look, switch to semi-realistic illustration (clean dark-fantasy painterly), or something else? The current assets mix painterly detail with pixel-art rendering; `SPRITE_SPEC.md` asks for crisp pixel art while new brief says "semi-realistic fantasy".
4. **Target on-screen size/scale:** Brief specifies readability at ~100–130 px rendered height; current default is 220×171 px (scale 1) and preview 232×180 px (1.2×). What is the shipping default and allowed range? Should the companion be smaller by default?
5. **"2.5D" definition:** Does 2.5D mean layered 2D cut-out rigging/puppet animation with pseudo-depth, or actual parallax/perspective transforms, or an orthographic 3D render? This affects tooling and acceptance tests.
6. **Personality/voice:** Any desired sound effects, speech/dialogue, reactions to browsing, or tool-assist features? No audio/voice assets or plans exist beyond README's "possible menus".
7. **Perching & page interaction scope:** Which page elements may the dragon perch on (headers/cards)? Is perching required for v1? Should it react to scroll/cursor/page content, and how should it avoid obstructing content/ads/forms?
8. **Multi-tab and per-site behavior:** Should each tab have an independent dragon, or one shared state/settings? Should users be able to disable per-site? Should position/scale persist across reloads? Current state is per-tab ephemeral and per-site not implemented.
9. **Distribution model:** Chrome Web Store public listing, unlisted/private, or personal unpacked? Store policies, privacy disclosures, permissions justification, and asset licensing depend on this.

### Technical unknowns

10. **Real Chrome extension runtime:** Does the current manifest/content script actually inject and render on live pages? Does runtime `fetch` of `chrome-extension://.../dragon.css` succeed under strict page CSP? Does `chrome.storage.local` work as assumed? Are there extension lifecycle/fullscreen/incognito issues? *(Never tested during this audit; Batch 1 audit also pending.)*
11. **Performance budget:** No measurements exist for per-tab CPU/GPU/memory/battery of current sprite approach (with rAF idle loop, 18 preloaded images, drop-shadow, will-change), nor for 2.5D/3D candidates. What is the acceptable budget for an always-on companion?
12. **Chosen rendering technology and asset tooling:** No decision yet among 2D fixes / 2.5D layered rig / 3D (or 3D-authoring→2D baking). What tools are available/acceptable (Blender, Rive/Spine, hand-painted layers, AI image tools with continuity control)? What is the licence/provenance of current sprites and the "user sprite sheet" walk frames? The external concept image `tairn_pixel_concept_1798183239970.jpg` was not found in the repo.
13. **Animation craft ownership:** Who authors/rigs/animates the character? The quality gap isn't only technical; it requires animation art direction (easing, overlap, timing, foot planting, expression). Is that available or to be learned/assisted?
14. **Frame/asset pipeline details of current sprites:** How were the 8 root sprites generated (same prompt/model/seed/reference? any master frame? were they chroma-keyed from a flat `#e5e7eb` background?), and where is the original sheet for the 12 walk frames? Needed to judge whether current assets are salvageable or should be retired. *(Unknown.)*
15. **Page compatibility matrix:** Which websites/browser versions must be supported? Any constraint about open vs closed shadow root, web-accessibility of resources, max z-index conflicts, pages with WebGL/GPU stress, fullscreen video, or strict CSP? No explicit support policy documented.
16. **Accessibility expectations:** Should the companion be hidden for reduced-motion users entirely, offered a static mode, or just paused? Should it be screen-reader silent/decorative? Any keyboard interactions expected?
17. **Preview/renderer maintainability:** Should the SVG alt renderer be kept as a supported animation mode (it lacks pose/fly/sleep/roar visuals beyond basic CSS), or archived as historical experiment? Similarly, is the `exp/pixel-tairn` branch to be deleted or kept as a reference?
18. **Testing/CI environment:** Is there a preferred way to run real-Chrome extension tests in this environment (the audit's in-app browser cannot load unpacked extensions; prior audit also couldn't verify via headless `--load-extension`), and what CI/dev tools may be added later?

---

## Appendix A — Audit Test Log and Limitations

**Environment:** Windows, PowerShell; working dir `C:\Users\anubh\Desktop\My Projects\chromedragon`; Python 3.14.2 with Pillow 12.1.0; Node v24.13.0; Chromium-based in-app browser (OpenCode browser tools) at viewport ~897×670 CSS px; local preview served via `python -m http.server 8123 --bind 127.0.0.1` (stopped after audit); temp analysis artifacts saved under `C:\Users\anubh\AppData\Local\Temp\opencode\` (not in repo).

**Commands / checks run:**

- `git log --oneline --all --decorate -n 50`; `git log --stat --all --oneline`; `git show` on `65ef6f8`, `c736eff`, `9114296`, `exp/pixel-tairn` assets; `git status --porcelain`; `git branch -a`; `git rev-parse HEAD`.
- `node --check` on each `src/**/*.js` → all 9 OK.
- Python script: `manifest.json` parse; existence checks for content scripts, icons, web_accessible_resources (including globs) → all present; `dragon.svg` XML parse → valid; 38 IDs, 0 duplicates; `DEFAULT_POSES` 18 file exists → all present; total sprite size 1,161.2 KB; repo excluding `.git` 1,267.9 KB.
- Python/Pillow image audit for all 20 sprites: dimensions, alpha stats, unique RGB, content bbox, edge-touching pixels, light-grey shadow/matte pixel counts, amber/green pixel detection, eye coordinate check vs CSS eyelid target region.
- Python/Pillow walk-frame pairwise diff: MAD 6.69–16.55; changed pixels (>12 threshold) 10.89%–30.39%.
- Contact sheet + zoom crops generated in temp and viewed (walk frames 00–11, root poses, idle head zoom, walk leg strip, dark/light composites).
- Preview runtime in browser (tab opened, waited for load, console checked level error → 0 messages):
  - Read shadow DOM geometry: stage 232×180.44 at x=490 y=476 (after state reset to idle); rig 232×180.44; eyelid 6.375×3.31 at x=684.18 y=554.49; img breathing animation `dc-sprite-breathe`; blink; status log listed `Active: idle-breathe, tail-sway, wing-idle`.
  - Autonomous observation: initial idle at x≈641 moved autonomously to x=343 facing left (rig computed `matrix(-1,0,0,1,0,0)`) with status log showing idle/walk activity at various times → autonomous behaviour active.
  - Walk sampling: clicked Idle then Walk (autonomous off); sampled pose/src every ~45 ms over ~1.2 s: `walk_06→07→…→11→00→…→07`, each pose ≈90–100 ms; stage transform updated each frame reducing x from 339 toward 336, 332… (facing left mirror). Stage classes included `dc-anim-breathe dc-anim-tail-sway dc-anim-wing-idle dc-anim-walk`.
  - Fly sampling: clicked Fly; sampled pose every ~50 ms: `fly_down(52ms)→fly_mid(217)→fly_up(382)→fly_mid(548)→fly_down(649)…`, all with computed img animation `dc-sprite-flap`.
  - State screenshots captured (paths in temp): idle-dark, idle-light, walk-dark (pose walk_03, facing left), roar-dark (fire visible), sleep-dark, plus paused mid-blink attempt. Viewed: light-grey shadow streak and pale rim halo on dark background; clean read on light; roar/ sleep poses rendered; no console errors.
  - Click-through probe: stage rect `{x:490,y:476,w:232,h:180.44}`; `document.elementFromPoint(710,485)` and (502,485) returned host (inner `dragon-sprite-rig`); point (470,566) returned page `stage-info` element → transparent rig corners intercept clicks.
  - Eyelid geometry at right-facing idle: lid x=684.17..690.55, y=554.49..557.80; img x=490 y=475.84 w=232 h=180.60; source eye amber pixels x≈310–313,y≈116–118 ⇒ rendered eye ≈ x 689.8–691.7, y 550.7–551.9 (no vertical overlap; minor horizontal sliver).
- Server stopped (`Stop-Process` on listener PID 13492) and browser tab closed after checks.

**Not performed / limitations:**

- No real Chrome unpacked extension load, no live-site injection, no `chrome://extensions`, no CSP testing, no real `chrome.storage` test.
- No frame-by-frame video/GIF motion review; animation judgments rely on runtime pose sampling, CSS/JS code, asset geometry, and still screenshots. "Smoothness" in motion was not visually verified end-to-end.
- No drag, click, or double-click manual interaction test in browser (code-inspected only); no full autonomous multi-minute session observation; no long-session memory/leak/CPU profiling; no accessibility (axe/Lighthouse) audit; no touch/pen testing; no multi-tab testing.
- No WebGL/3D/2.5D prototype produced (out of scope for inspection-only audit).
- No modifications were made to project source/assets/docs/Git; only this `CHROME_DRAGON_PROJECT_AUDIT.md` file was added (plus temporary external files in OS temp).

---

## Appendix B — Evidence Source Index

| Topic | Primary evidence |
|---|---|
| Product vision/roadmap | `README.md`, `CONTEXT.md`, `SPRITE_SPEC.md`, `BATCH_1_AUDIT.md`, commit messages |
| Manifest/extension config | `manifest.json`; git commit `9114296` |
| Renderer implementation | `src/core/sprite-dragon-renderer.js`, `src/core/dragon-renderer.js`, `src/styles/dragon.css` |
| Animation system | `src/core/animation-registry.js`, `src/core/animation-controller.js`, `src/styles/dragon.css` |
| Behaviour/movement/interaction | `src/core/behaviour-scheduler.js`, `src/core/movement-engine.js`, `src/core/interaction-controller.js` |
| Composition root | `src/content/content-script.js` |
| Storage | `src/storage/shared-storage.js` |
| Preview harness | `preview/index.html`, `preview/preview.js`, `preview/preview.css` |
| Sprite measurements | Pillow analysis results recorded in §6.1/§7.3 and Appendix A |
| Runtime observations | In-app browser checks on `http://127.0.0.1:8123/preview/` recorded in Appendix A |
| Git history | `git log --stat --all`, `git show` outputs summarized in §13 |
| Icons | `icons/icon16.png`, `icon48.png`, `icon128.png` |

*End of audit document.*

