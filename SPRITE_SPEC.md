# Tairn (*Fourth Wing*) — Lead Pixel Animation Artist Brief

> **Role:** Act as Lead 2D Pixel Animation Artist & Character Animator.  
> **Goal:** Bring **Tairn** (from *Fourth Wing*) to life inside a Chrome browser extension as a living, expressive, battle-hardened black dragon. You have full creative freedom over frame counts, anticipation, follow-through, and timing—as long as **character continuity** from the attached Master Reference Image and the **technical sprite-sheet contract** below are strictly maintained.

---

## 1. Character Continuity Lock (Match Attached Reference Image)

Use the **attached Master Reference Image** as the strict visual anchor for every single frame:
- **Art Style:** Crisp 64-bit dark-fantasy 2D pixel art; sharp pixel clusters, clean `1px` dark outlines (`#090b0f`). No blurry gradients, no anti-aliased haze, no text, no labels, and no visible grid lines.
- **Palette:**
  - Scales: `#14171f` (obsidian) & `#222734` (charcoal highlight), `#353d4f` / `#485166` ridges
  - Underbelly armor: `#2b313e` / `#485060`
  - Wings: `#191d27` / `#232938` with scarred X-marks and battle-notched trailing edges
  - Horns, talons & Morningstartail spikes: `#7a8396`
  - Eye: `#f59e0b` (amber-gold) with `#fde68a` glint and `#07090c` vertical slit pupil
- **Anatomy Lock:** Keep Tairn's exact proportions—heavy angular brow, swept-back twin horns + cheek spurs, massive scarred bat wings, segmented throat/chest plates, and long spiked tail ending in a heavy **Morningstartail** spiked mace.
- **Shadow Rule:** Do **not** bake a grey ground shadow under paws in new frames (shadows will be rendered dynamically so airborne, perched, and roaring poses look clean on any webpage).

---

## 2. Technical Output Contract

- **Facing:** All frames **right-facing side profile** (left-facing will be mirrored in code).
- **Cell Size:** Uniform **`360×280` px** per frame.
- **Baseline Alignment:**
  - Grounded / perched poses: feet planted on baseline **`y = 268`** (`~95.7%` from top of cell).
  - Airborne poses: centered vertically inside the `360×280` cell.
  - Effects (fire, smoke, tail whip arc): must stay **fully inside** the `360×280` cell with zero edge clipping.
- **Deliverable:** Clean transparent PNG sprite sheet(s) (or single master atlas PNG) + a JSON manifest mapping each animation ID to `{ frames, fps, loop, row/coords }`.

---

## 3. Required Behaviours & Creative Direction

*(You decide the exact frame count, pacing, anticipation, and follow-through needed for silky, weighty animation.)*

### Grounded & Ambient
- **`idle`** *(loop)* — Heavy, poised breathing; subtle wing settle and Morningstartail balance. Should feel like a massive, alert apex predator resting in the corner of the screen.
- **`smoke_snort`** *(one-shot)* — Pure Tairn exasperation/dry amusement: a sharp nostril flare puffing dark smoke and tiny amber sparks without unleashing full fire.
- **`walk`** *(loop)* — Heavy, weighty quadruped stride with natural shoulder/hip counter-motion, subtle tail balance, and folded wings.

### Aerial & Transitions
- **`takeoff`** *(one-shot)* — Weighty crouch-coil and explosive wing-snap launch from ground (`y = 268`) into flight.
- **`fly`** *(loop)* — Powerful, fluid wingbeat cycle with legs tucked and Morningstartail streaming behind. Make the downstroke feel heavy and airborne.
- **`dive_swoop`** *(loop/hold)* — Angled downward aerial bank/dive with wings swept back before flaring to land.
- **`land`** *(one-shot)* — Dramatic air-brake wing flare, talons reaching down, heavy knee-absorbing touchdown onto `y = 268`.

### Rest & Recovery
- **`sleep`** *(loop)* — Curled up with eyes closed, scarred wings draped over back, Morningstartail wrapped protectively, slow deep breathing.
- **`wake_stretch`** *(one-shot)* — Natural transition out of `sleep`: stretching forepaws forward, arching back, unfurling wings before settling into `idle`.

### Webpage Perching (DOM Elements)
- **`perch`** *(loop)* — Upright, balanced stance gripping a horizontal ledge at `y = 268`, wings tucked tight, Morningstartail hanging/swaying behind.
- **`crouch_peer`** *(loop)* — Low predator crouch from `perch`, peering curiously/narrow-eyed down at the cursor or page content below.

### Mood & Combat (Tairn Personality)
- **`fire_roar`** *(one-shot)* — Fierce open-jaw roar unleashing a bright amber-orange flame jet + flared wings (flame contained cleanly inside the `360×280` cell).
- **`tail_whip`** *(one-shot)* — Tairn's signature **Morningstartail** warning strike: coiled anticipation, fast spiked-mace whip arc, heavy follow-through.
- **`wing_flare`** *(one-shot)* — Dominance/irritation mantle: lowered horned brow and scarred wings snapping wide to maximum span.
