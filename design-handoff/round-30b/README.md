# Kaleo wallpapers - Round 30b - Tablet hero and phone desks

Adds to the Round 30 pack (use both). Same pipeline: rendered from the 6144 masters, AVIF 10-bit 4:4:4 (crf 18) with a JPEG fallback (quality 92, 4:4:4). Masters unchanged.

## Files and where each goes

Build input = the name `scripts/wallpapers-build.mjs` reads in the pack's `scenes/<scene>/` folder (copy the JPEG there under that name).

| Folder / file | Size | Site use | Build input |
|---|---|---|---|
| hero 1280 / Focus - 01 - Sage stones - hero 1280 | 2560x2560 (1280x1280 at 2x, square) | NEW: Focus hero from 768 to 1279 wide | `focus-hero-1280x1280@2x.jpg` (new) |
| desk phone / Stream - 01 - Lime discs - desk phone | 716x1040 | Phone desk under 640 wide. Replaces `scenes/stream/deskphone-*` | `stream-desk-phone-358x520@2x.jpg` (replace) |
| desk phone / Night - 01 - Amber crescent - desk phone | 716x1040 | Phone desk under 640 wide. Replaces `scenes/night/deskphone-*` | `night-desk-phone-358x520@2x.jpg` (replace) |

## Focus hero bands (exact breakpoints)

| Width | Crop |
|---|---|
| 0 to 767 | hero 390 |
| 768 to 1279 | hero 1280 (new) |
| 1280 to 1599 | hero 1440 |
| 1600 and up | hero 1920 |

Media queries: `(max-width: 767px)`, `(min-width: 768px) and (max-width: 1279px)`, `(min-width: 1280px) and (max-width: 1599px)`, `(min-width: 1600px)`. The crop is square so one file covers portrait tablets (768x1024 to 1024x1366) and landscape (1024x768 to 1279x800). Sizes for the 1280 band: `(max-aspect-ratio: 1/1) 100vh, 100vw`.

## Code changes for the Builder

1. wallpapers-build.mjs: the regex already reads `-hero-1280x1280@2x.jpg` as `hero-1280`. Add `"hero-1280": [768, 1024, 1280, 1920, 2560]` to LADDER (hero encoding, AVIF + JPEG).
2. wallImages.ts: add `"1280"` to HeroCrop (aspect 1). For a wallpaper with crops 390, 1280, 1440 and 1920, use the four bands above in that order (390, 1280, 1920, then 1440 as the default for 1280 to 1599). Only Focus has a 1280 crop.
3. Phone desks: rebuild Stream and Night. Same names.
4. Badge colours: see "Badge token" below.

I tested all of this on a local copy of round-25-docs (not committed).

## Phone desks (358x520), all 7 Scenes

Checked at 390x844 (3x) on every desk that uses them: Seven moods, Try it (Scenes for each Scene; Island and Control Center use Night), Everyday (Focus) and Before and after (Chill).
- Focus, Game, Chill, Code and Create: the piece is already off the crop (atmosphere only). Nothing under UI, no change.
- Stream: the discs sat under the Island pill. Night: the crescent sat under the key row and the dock. No placement clears the UI at phone size (the widgets fill the moods desk), so both are re-cut as atmosphere like the other five: Stream shows the lit floor, Night the sea and the far lights.

## Badge token (Figma: badge/fill, badge/text in Kaleo - Tone)

One pair with a value per tone. It follows the surface under the badge, not the Scene:

| Surface | badge/fill | badge/text | Text on fill | Fill on glass (worst) |
|---|---|---|---|---|
| Light glass (dark ink) | #9A2B18 (state/down) | #F8F6F1 (page/raised) | 7.12:1 | 4.27:1 |
| Dark glass and Solid | #FFB3A3 (state/badge-hi, new) | #181A1F (page/raised) | 10.14:1 | 3.08:1 |

Measured on the glass behind the bell badge in the hero, all 7 Scenes and the Desktop (light and dark system), each in Clear, Prism, Frost and Solid (36 surfaces), using the 10th to 90th percentile of the glass so refraction highlights count. CSS: see "CSS for changed tokens" below. The pair is picked from the surface's own ink, so it also follows the Solid fix (a Solid surface now takes its own tone). This replaces the Scene accent on the badge.

## Checks

All measured with no scrim (text shown against text hidden, worst 5% of each text box):
- Focus hero, 11 views from 768x1024 to 1279x800: 731 text areas, lowest 4.59. The stones sit below the headline and chips and clear of the widget column, keys row and dock in every view.
- Phone desks, Stream and Night on Seven moods and Try it (Scenes, Island, Control Center): 105 text areas, all visible text passes, lowest 8.02.
- Try it, Edit chapter: see "Edit sheet, Solid and Done" below.

## Edit sheet, Solid and Done (13 Dec, second pass)

### What changed on the site (tested locally on round-25-docs, not committed)

1. **Try it, Edit sheet = panel treatment.** Like Start search, Alt+Tab, Settings and License: glass/blur-panel (24) and glass/guard as the top fill where the wall under it has mixed 48 px patches. No new guard strength. The rule was run on the site's own walls under the sheet (blurred 24 px, light ink: any patch's brightest 5% above 0.183; dark ink: any patch's darkest 5% below 0.215):
   - 640 px and up (tour crops): Focus 9 of 154 patches mixed, Stream 8, Code 2 -> **Guard**. Desktop, Game, Chill, Night, Create -> Glass.
   - Under 640 (phone desks): no mixed patches in any Scene -> Glass.
   - TourTray.tsx: the sheet gets `className="kg tt-sheet ..."` and `data-scene={look}` (TourStage passes `look`).
   - Note: the sheet's glass follows the page style (the hero's Clear/Prism/Frost/Solid), not the tour's own Style control; the recipe rule wins over `.kg`. Measured with both set to the same style.
2. **Solid follows the surface's tone.** Cause: the Round 15 Solid rule forced every glass surface (and the Island skins) to a fixed dark fill, while the desk mocks (Try it, Seven moods) keep their wall's ink, so light-wall Scenes got dark ink on a dark Island, dark widgets and a dark sheet. Fix: the Solid fill is page/raised picked from the surface's own `--ink`, like the glass recipe: #F8F6F1 under dark ink, #181A1F under light ink. The Island skins (site, kit, moods) take the same values. The hero, nav and dock set light ink in Solid, so they stay dark exactly as before.
3. **Done (tour) = action/fill + action/on** (App context: accent/tile + accent/on-tile), like every primary button.

### CSS for changed tokens

```css
/* Tokens */
:root { --kd-glass-blur-panel: 24px; }                     /* glass/blur-panel */
.kt-dark  { --kd-glass-guard: rgb(14 16 20 / 0.55); }      /* glass/guard Dark  #0E1014 55% */
.kt-light { --kd-glass-guard: rgb(251 250 247 / 0.62); }   /* glass/guard Light #FBFAF7 62% */

/* Primary button in the tour (App context) */
.tt-done {
  --kd-action-fill: var(--kd-accent-chip);   /* action/fill -> accent/tile */
  --kd-action-on: var(--kd-accent-on);       /* action/on   -> accent/on-tile */
  color: var(--kd-action-on);
  background: var(--kd-action-fill);
}

/* Edit sheet: panel blur, guard where the patches are mixed (640 px and up) */
:is(#gc-, .kg).tt-sheet {
  -webkit-backdrop-filter: blur(var(--kd-glass-blur-panel));
  backdrop-filter: blur(var(--kd-glass-blur-panel));
}
.experience[data-style="solid"] :is(#gc-, .kg).tt-sheet { -webkit-backdrop-filter: none; backdrop-filter: none; }
@media (min-width: 640px) {
  .experience:not([data-style="solid"]) :is(#gc-, .kg).tt-sheet:is([data-scene="focus"], [data-scene="stream"], [data-scene="code"]) {
    background: linear-gradient(var(--kd-glass-guard), var(--kd-glass-guard)), var(--gc-fill);
  }
}

/* Solid: page/raised in the surface's own tone (replaces the fixed rgb(14 16 20 / 0.92) block;
   t = clamp(0, (r - 40) / 180, 1) on --ink, as in the glass recipe). Add .isl to the list. */
.experience[data-style="solid"] :is(#gc-, .topnav, .kdock-glass, .kg, .md-glass, .site-pill, .hk-keys, .edit-tray, .wpk-panel, .menu-sheet, .dock-tip, .back-to-top, .kwidget, .glass, .lw-glass, .hero-card, .gc-surface, .gc-raised, .isl),
:is(#gc-, .lw-glass.is-solid) {
  --gc-fill: rgb(from var(--ink) calc(248 - 224 * t) calc(246 - 220 * t) calc(241 - 210 * t));
  --gc-edge: rgb(from var(--ink) calc(22 + 229 * t) calc(24 + 226 * t) calc(27 + 220 * t) / calc(0.1 + 0.04 * t));
  --gc-hi: rgb(from var(--ink) 251 250 247 / calc(0.6 - 0.38 * t));
  --gc-shade: rgb(from var(--ink) 0 0 0 / calc(0.06 + 0.26 * t));
  --gc-drop: rgb(from var(--ink) 0 0 0 / calc(0.12 + 0.18 * t));
  -webkit-backdrop-filter: none;
  backdrop-filter: none;
}
/* Island skins in Solid (replaces the fixed dark .isl-site/.isl-kit/.isl-md block) */
.experience[data-style="solid"] :is(.isl.isl-site, .isl.isl-kit, .isl.isl-md) {
  --isl-fill: var(--gc-fill); --isl-blur: none;
  --isl-rim: var(--gc-edge); --isl-hi: var(--gc-hi); --isl-shade: var(--gc-shade);
}
[data-glass="solid"] .isl.isl-kit { --isl-fill: var(--kt-glass); --isl-blur: none; }

/* Badge pair (badge/fill, badge/text), picked from the surface's ink */
.td-badge {
  --kd-badge-fill: rgb(from var(--ink) calc(154 + 101 * t) calc(43 + 136 * t) calc(24 + 139 * t)); /* #9A2B18 / #FFB3A3 */
  --kd-badge-text: rgb(from var(--ink) calc(248 - 224 * t) calc(246 - 220 * t) calc(241 - 210 * t)); /* #F8F6F1 / #181A1F */
  background: var(--kd-badge-fill);
  color: var(--kd-badge-text);
}
```
(Write `t` out as `clamp(0, (r - 40) / 180, 1)` in real CSS.)

### Re-measured

Try it, Edit chapter, all 8 Scenes x 4 styles at 1440 and at 390, plus the Solid style again after the Solid fix: 4,335 text areas, no scrim, worst 5% of each box.
- Every Scene and style passes 4.5:1, except one: **Night (and Desktop, which shows Night) in Clear and Prism at 1440, the selected "Notion" tile label, 3.65:1.** Its tile is selected with the old translucent accent tint over the bright part of the crescent, and the patch rule doesn't call those patches mixed. Fixed the same morning, see "Selected Edit tiles" below: now 10.65:1.
- Not counted: the disabled Left and Right edge options (exempt), and text under the sheet (the calendar card behind it at 390).
- Solid, light-wall Scenes (Focus, Chill, Create): the Island, desk widgets and sheet now pass; before, 1.0 to 1.4:1.
- Solid on the hero and Seven moods (Focus, Chill, Create, Night; 1440 and 390): all pass.
- Done on Chill: passes (was 4.30).
- The bell badge "3" on Chill still reads 4.25:1 until the badge CSS above lands.

## Selected Edit tiles (13 Dec, third pass)

Selected tiles in the Edit sheet now use the state rule: solid accent/tile with accent/on-tile, like every selected state (Figma Tray tile 155:6524 "In dock" already did; its widget glyph I155:6520;57:6 moved to accent/text because it sits on chip/base).

```css
.tt-tile.is-on {
  background: var(--kd-accent-chip);          /* accent/tile (site: accent/chip) */
  box-shadow: inset 0 0 0 1px var(--accent);
  color: var(--kd-accent-on);                 /* accent/on-tile */
}
.tt-tile.is-on:hover { background: var(--kd-accent-chip); filter: brightness(1.06); }
```
TourTray.tsx: the selected label is `font-semibold text-[var(--kd-accent-on)]` and the "in dock" dot is `bg-[var(--kd-accent-on)]` (were the translucent tint's ink).

Re-measured: 24 views (all 8 Scenes in Clear at 1440 and 390, plus Prism at 1440). "Notion" is 10.65:1 in Night and Desktop, Clear and Prism (was 3.65). No other misses; the Chill bell badge "3" stays at 4.25 until the badge CSS above lands. Images in this pack are unchanged; only this README changed.

