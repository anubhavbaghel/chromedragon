# Tairn (*Fourth Wing*) — Master Sprite Brief & Continuity Spec

> **Purpose:** Complete, self-contained specification and direction brief to hand off (alongside the Master Reference Image) so all remaining 2D pixel-art animations are generated with 100% character continuity.

---

## 1. Master Reference Review & Lock

**Master Reference Image:** `src/assets/sprites/tairn_idle.png` (or `tairn_pixel_concept_1798183239970.jpg`)

### Review of Current Master
- **Keep as-is (Strong):** Obsidian-black/charcoal scale clusters, segmented charcoal underbelly armor, fierce angular brow with glowing amber-gold slit eye, swept-back twin horns + cheek spurs, battle-notched scarred bat wings, and the spiked **Morningstartail** mace.
- **Enhancement Rule for New Frames:** Do **not** bake a grey ground shadow under the paws in new frames (especially airborne, perched, and roaring poses)—shadows will be handled dynamically by the renderer so Tairn looks clean on both dark and light websites.

---

## 2. Character Continuity Lock (Non-Negotiable)

- **Art Style:** Crisp 64-bit dark-fantasy 2D pixel art; sharp pixel clusters and clean `1px` dark outlines (`#090b0f`). Zero painterly blur, zero anti-aliased haze, zero text/labels/grid lines.
- **Palette Lock:**
  - Primary scales: `#14171f` (obsidian) & `#222734` (charcoal highlight)
  - Ridge/bone highlights: `#353d4f` / `#485166`
  - Underbelly armor: `#2b313e` / `#485060`
  - Wing membranes: `#191d27` / `#232938` with subtle X-scars and notched trailing edges
  - Horns, talons & Morningstartail spikes: `#7a8396`
  - Eye: `#f59e0b` (amber-gold) with `#fde68a` glint and `#07090c` vertical slit pupil
- **Facing:** All frames **right-facing side profile** (left-facing is mirrored in code via `scaleX(-1)`).
- **Canvas & Alignment:**
  - Uniform cell size: **`360×280` px** per frame.
  - Grounded poses: feet planted on baseline **`y = 268`** (`~95.7%` from top of cell).
  - Airborne poses: centered vertically in the `360×280` cell.
  - Output format: Single master sprite-sheet PNG (or per-animation grid PNGs) on a transparent background (or flat `#e5e7eb` for clean keying) + a JSON manifest (`{ animationId: { row, frames, fps, loop } }`).

---

## 3. Complete 14-Animation Roster (Book-Accurate Tairn)

### Already Completed
- **`walk` (12 frames — Done):** `src/assets/sprites/walk/tairn_walk_00.png` .. `tairn_walk_11.png` (4×3 quadruped stride).

### Remaining Animations to Generate (13 Sequences)

1. **`idle` (6 frames, loop, 6 fps)**
   - Subtle chest/ribcage rise & fall, slight wing-tip settle, minimal tail tip sway.
   - *(Note: Eye blinking can use a closed-eye frame or our existing CSS eyelid mask.)*

2. **`smoke_snort` (5 frames, one-shot, 10 fps)** — *Tairn exasperation/amusement*
   - Frame 1: Slight head pull-back, brow furrowed.
   - Frame 2–4: Sharp nostril flare releasing curling dark-grey smoke & tiny amber sparks.
   - Frame 5: Smoke dissipating, return to neutral `idle`.

3. **`fly` (12 frames, loop, 8–10 fps)** — *Airborne wingbeat*
   - Frames 1–2: Peak upstroke → wrists begin driving down.
   - Frames 3–4: 45° upper-mid → level horizontal glide.
   - Frames 5–6: 45° lower-mid → deep power downstroke beneath body (body lifted).
   - Frames 7–8: Wingtip curl → recovery fold (wrists tucking to cut drag).
   - Frames 9–12: Mid-recovery → upper-recovery → unfurl → pre-peak into Frame 1.
   - Legs tucked neatly underneath; Morningstartail streaming behind.

4. **`dive_swoop` (4 frames, loop/hold, 8 fps)** — *Aerial bank/dive*
   - Body angled ~30° downward, wings swept sharply back in a high-speed tuck, Morningstartail trailing straight.

5. **`takeoff` (5 frames, one-shot, 12 fps)**
   - Frame 1–2: Deep crouch-coil, wings pulled forward/down.
   - Frame 3–5: Explosive hind-leg push-off, wings snapping upward into airborne `fly`.

6. **`land` (5 frames, one-shot, 12 fps)**
   - Frame 1–2: Wings flared wide forward as air-brakes, talons reaching down.
   - Frame 3–5: Talons touch `y = 268` baseline, knees absorb weight, wings fold back to `idle`.

7. **`sleep` (4 frames, loop, 3 fps)**
   - Curled comfortably on ground (`y = 268`), eyes closed, head near front paws, wings draped over back, Morningstartail wrapped around body; gentle 2px slow breathing rise/fall.

8. **`wake_stretch` (5 frames, one-shot, 8 fps)**
   - Transition from `sleep` → front paws extending forward, back arching low, wings stretching high upward → settling into `idle`.

9. **`perch` (4 frames, loop, 5 fps)** — *For landing on DOM headings/cards*
   - Upright alert stance with talons gripping a horizontal ledge at `y = 268`, wings tucked tight, Morningstartail hanging/swaying slightly below/behind.

10. **`crouch_peer` (4 frames, loop, 6 fps)** — *Watching cursor/webpage below*
    - Low predator crouch from `perch`, neck extended slightly downward, amber eyes narrowed, watching below.

11. **`fire_roar` (7 frames, one-shot, 12 fps)**
    - Frame 1–2: Head reared back, throat glowing amber, jaws cracking open.
    - Frame 3–5: Full roaring flame jet extending right (**contained fully inside the `360×280` cell—no right-edge clipping!**), wings flared aggressively.
    - Frame 6–7: Flame tapering to embers/smoke, jaws closing back to `idle`.

12. **`tail_whip` (6 frames, one-shot, 14 fps)** — *Morningstartail signature attack*
    - Frame 1–2: Weight shifts forward, Morningstartail coils back tight.
    - Frame 3–4: Fast horizontal/diagonal whip-arc forward/downward with the spiked mace (subtle pixel motion-blur arc).
    - Frame 5–6: Follow-through slam & recoil back to `idle`.

13. **`wing_flare` (5 frames, one-shot, 10 fps)** — *Dominance / irritation mantle*
    - Frame 1: Head lowers, brow narrows.
    - Frame 2–4: Both scarred wings snap wide open to maximum span, chest puffed.
    - Frame 5: Controlled fold back to `idle`.
