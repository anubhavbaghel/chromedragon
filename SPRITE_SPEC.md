# Tairn (*Fourth Wing*) — Master Sprite Sheet Specification & Prompts

## 1. Reference Master Images (Use for Continuity Lock)
Attach one of these as the **character reference image** in every generation:
- **Clean Transparent Master:** `src/assets/sprites/tairn_idle.png`
- **Original High-Res Concept:** `tairn_pixel_concept_1798183239970.jpg` (artifact dir)

---

## 2. Technical Continuity Rules
- **Style:** Crisp 64-bit dark-fantasy pixel art (tight pixel clusters, sharp 1px dark outlines `#090b0f`, zero blurry anti-aliasing or painterly gradients).
- **Direction:** All poses **right-facing side profile** (left-facing is mirrored in code via `scaleX(-1)`).
- **Color & Anatomy Lock:**
  - **Scales:** Obsidian-black (`#14171f`) & dark charcoal (`#222734`) with slate rim highlights (`#353d4f`).
  - **Underbelly / Throat:** Segmented charcoal-ash armor plates (`#2b313e` / `#485060`).
  - **Eye:** Glowing **amber-gold** (`#f59e0b` / `#fde68a`) with a sharp vertical black slit pupil and fierce angular brow.
  - **Horns:** One pair of heavy swept-back curved obsidian horns + jagged cheek/jaw spikes.
  - **Wings:** Massive dark bat-like wings with a thumb spur at the wrist, battle-scarred trailing edge notches, and subtle X-scars on the membrane.
  - **Tail:** Long muscular spiked tail ending in a heavy **spiked Morningstartail mace**.
- **Canvas & Alignment:**
  - Uniform frame cell size (recommended **`360×280`** or **`256×256`** per cell in a sprite sheet grid).
  - Grounded poses must keep feet planted on the **same horizontal baseline** (`~95%` from top of cell).
  - Background: **Transparent PNG** or flat solid **`#e5e7eb`** light grey (no ground shadow baked into airborne frames).

---

## 3. Complete Animation Frame Plan (Full Continuity)

### A. Idle & Blink (`idle`, 4 frames + blink)
1. `idle_0`: Neutral poised stance (matches Master).
2. `idle_1`: Subtle chest & wing rise (inhale peak).
3. `idle_2`: Slight head-turn/ear-twitch alert pose.
4. `idle_3`: Exhale settle back to neutral.
*(Blink can be handled by our CSS eyelid mask or 1 `idle_blink` frame with amber eye closed.)*

### B. Walk Cycle (`walk`, 6 frames — smooth quadruped gait)
1. `walk_0` (Contact R): Right foreleg extended forward, left hind leg pushing off.
2. `walk_1` (Down): Body dips 2–3px as weight shifts onto right foreleg.
3. `walk_2` (Pass): Left foreleg passing forward, right hind leg lifting.
4. `walk_3` (Contact L): Left foreleg extended forward, right hind leg pushing off.
5. `walk_4` (Down L): Body dips 2–3px as weight shifts onto left foreleg.
6. `walk_5` (Pass L): Right foreleg swinging forward into `walk_0`.

### C. Takeoff & Landing (`takeoff` / `land`, 4 frames)
1. `takeoff_0`: Deep crouch, wings coiled forward, tail braced.
2. `takeoff_1`: Hind legs pushing off ground, wings snapping upward.
3. `land_0`: Wings flared wide forward to brake, talons reaching down.
4. `land_1`: Talons touch ground, knees bent absorbing impact.

### D. Flight Loop (`fly`, 6 frames — fluid wingbeat)
1. `fly_0`: Wings at highest peak (upstroke).
2. `fly_1`: Wings sweeping down to 45° above body.
3. `fly_2`: Wings level horizontally (mid-stroke glide).
4. `fly_3`: Wings sweeping down past torso.
5. `fly_4`: Deepest downstroke beneath body, body lifted slightly.
6. `fly_5`: Wings folding/recovering upward toward `fly_0`.

### E. Sleep (`sleep`, 3 frames)
1. `sleep_0`: Curling down, tail wrapping around paws.
2. `sleep_1`: Eyes closed, chest expanded (slow inhale).
3. `sleep_2`: Eyes closed, chest lowered (slow exhale).

### F. Fire Roar (`roar`, 5 frames)
1. `roar_0`: Head pulled back, jaw cracking open, faint amber glow in throat.
2. `roar_1`: Jaws wide open, bright ember burst at mouth.
3. `roar_2`: Full roaring flame jet extending right (keep flame inside cell bounds!).
4. `roar_3`: Sustained flame flicker + wings flared wide.
5. `roar_4`: Jaw closing, trailing wisps of smoke/embers.

### G. Perch / Curious Glance (`perch`, 3 frames)
1. `perch_0`: Perched upright on a ledge, talons gripping edge, wings tucked tight.
2. `perch_1`: Head tilted slightly downward/curious (observing webpage).
3. `perch_2`: Tail Morningstartail swinging gently behind ledge.

---

## 4. Master Prompt Template (Copy-Paste Ready)

> **Attach `tairn_idle.png` (or `tairn_pixel_concept_1798183239970.jpg`) as the Character Reference.**

```text
Using the attached reference image of Tairn (obsidian-black dragon), generate a [N]-frame 2D pixel-art sprite sheet in a single horizontal row on a flat solid #e5e7eb light-grey background.

STRICT CHARACTER CONTINUITY:
- Keep the EXACT same dragon design, proportions, scale shading, and silhouette as the reference image.
- Obsidian-black & dark charcoal scales (#14171f, #222734), segmented charcoal underbelly armor, glowing amber-gold slit eye, one pair of swept-back obsidian horns, battle-notched scarred bat wings, and a long spiked tail ending in a spiked Morningstartail mace.
- Crisp 64-bit pixel art with sharp pixel clusters and 1px dark outlines. No blurry gradients, no anti-aliased haze, no text, no grid lines, no borders.

POSE SEQUENCE (left to right, evenly spaced, all facing right, same scale & ground baseline):
[Paste the numbered frame descriptions from Section 3 above, e.g. Walk Cycle frames 1-6]
```
