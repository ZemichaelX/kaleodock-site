# Kaleo wallpapers - Round 32b - Short desktop heroes

Round 32 with one change: Stream's short hero now shows the Lime discs at the right edge instead of the plain wallpaper. Everything else is the same as Round 32.

A new hero crop for short desktop windows, where the 1440 crop (16:10) loses its top and bottom to cover and the glass piece lands under the dock, the tray or the widgets. One crop covers all four sizes asked for: 1536x816 and 1536x864 (a 1920 laptop at 125%), 1366x768 and 1280x720.

Same pipeline as Round 30: rendered from the 6144 Scene masters (Scene 01) and the Four petals source, solved against the real UI boxes measured on the site, AVIF 10-bit 4:4:4 (sRGB, full range, crf 18) with a JPEG fallback (quality 92, 4:4:4). No scrim. The masters are unchanged, so none are included.

## The crop

- 1536x832 (24:13), rendered at 3072x1664 (2x).
- Width ladder: 1280, 1536, 1920, 2560, 3072.
- Band: `(min-width: 1280px) and (max-width: 1599px) and (min-aspect-ratio: 17/10)`.
  - 1536x816 at 1.25x: 1.88, short crop.
  - 1536x864 at 1.25x: 1.78, short crop.
  - 1366x768: 1.78, short crop.
  - 1280x720: 1.78, short crop.
  - 1440x900 and 1280x800 (16:10, 1.6) keep the 1440 crop, as now.
- One crop per Scene, placed so it clears the union of all eight layouts it serves: four sizes, each with the pre-launch card and with the launched row (Download free, Buy, the 3 chips).

## Files and where each goes

Build input = the name `scripts/wallpapers-build.mjs` reads in the pack's folder. Copy the JPEG there under that name. The script already picks up any `-hero-<w>x<h>@2x.jpg` as crop `hero-<w>`.

| hero short / file | Build input (new) | Pack folder |
|---|---|---|
| Focus - 01 - Sage stones - hero short | `focus-hero-1536x832@2x.jpg` | `scenes/focus/` |
| Game - 01 - Red blades - hero short | `game-hero-1536x832@2x.jpg` | `scenes/game/` |
| Stream - 01 - Lime discs - hero short | `stream-hero-1536x832@2x.jpg` | `scenes/stream/` |
| Chill - 01 - Apricot glass - hero short | `chill-hero-1536x832@2x.jpg` | `scenes/chill/` |
| Night - 01 - Amber crescent - hero short | `night-hero-1536x832@2x.jpg` | `scenes/night/` |
| Code - 01 - Glass cubes - hero short | `code-hero-1536x832@2x.jpg` | `scenes/code/` |
| Create - 01 - Blush loop - hero short | `create-hero-1536x832@2x.jpg` | `scenes/create/` |
| Desktop - 01 - Four petals - hero short | `four-petals-light-hero-1536x832@2x.jpg` | `desktop/four-petals-light/` |
| Desktop - 02 - Four petals at night - hero short | `four-petals-dark-hero-1536x832@2x.jpg` | `desktop/four-petals-dark/` |

Each comes as .avif and .jpg. The site's own encodes come from the JPEG via the build script (hero settings: AVIF q88 up to 1920 wide, q84 above, JPEG q90).

## Stream: discs at the right edge (Round 32b)

The discs come in from the right edge, mirrored so the row recedes to the left, in the gap between the widget column and the Scene hint, just above the dock. The big discs sit out of frame; what shows is the tail of the row (about 120 x 60 px at 1536x816, a little less at 1280x720, where cover trims the right edge).

Placement on the 1536x832 frame: scale 0.275, ox 1412, oy 492, mirrored.

It passes both rules, so it replaces the plain version:
- No UI touches the discs in any of the 8 views. Smallest gap 22.6 px (1280x720), 32.2 px at 1536x816.
- 656 text areas, all at 4.5:1 or better. Lowest 8.0 ("7 days, every feature, no card." at 1536x816, launched). The Scene hint next to the discs reads 14.0 or higher.

No larger placement works: the nav bar and the dock run the full width, so the only free frame edges are the left and right strips beside the two columns, and the discs' row is one connected shape that would cross the widgets at any bigger size.

`check - Stream plain and edge.jpg` shows both at 1536x816 (launched) and 1280x720 (pre-launch). The plain version stays in the Round 32 zip if it's ever wanted.

## Code changes for the Builder

All in `builder-patch.diff` (against round-25-docs, dc96cac). `wallFiles.ts` is written by the build script, so it isn't in the diff.

1. `scripts/wallpapers-build.mjs`: add `"hero-1536": [1280, 1536, 1920, 2560, 3072]` to LADDER, and `"1536"` to the hero type it writes into wallFiles.ts.
2. `src/lib/wallImages.ts`:
   - `HeroCrop` gets `"1536"`; `CROP_ASPECT["1536"] = 24 / 13`.
   - A new `SHORT` band with the media query above, `sizes: "(max-aspect-ratio: 24/13) 185vh, 100vw"`.
   - Scenes (`1440,1536,1920,390`): 4k, 1920, SHORT, then 1440. The 1440 band's `only` becomes 768 to 1279 any aspect, plus 1280 to 1599 under 17:10.
   - Focus (`1280,1440,1536,1920,390`): the Round 30b list with SHORT before 1440; 1440's `only` becomes 1280 to 1599 under 17:10 (the 1280 crop keeps 768 to 1279).
   - Four petals: SHORT goes after 2560 and before 4k. The 1920 band's second clause and the 1366 band's `only` stop at 1279 instead of 1599, so SHORT owns 1280 to 1599 at 17:10 and wider.
3. Rebuild the pack. Nothing else changes.

I tested all of this on a local copy of round-25-docs (not committed).

## Checks

Checked in a browser at 1536x816 and 1536x864 at 1.25x, 1366x768 and 1280x720, each pre-launch and launched (`?checkout=1`): 9 wallpapers x 8 views = 72 views. All 72 load `hero-1536`.

- Stream figures in this list are for the Round 32 plain version; the edge version's are in the Stream section above.
- Clearance (sculpture mask against every UI box: headline, buttons, card, chips, widgets, Island, Scene keys, hint, dock): no overlap in any view, smallest gap 19 px. Before this round, with the 1440 crop: Stream and Chill touched UI in 8 of 8 views, Code and Create 8 of 8, Night 6 of 8, Focus and Game 5 of 8, Four petals 2 of 8 each.
- Contrast, measured with no scrim (text shown against text hidden, worst 5% of each text box): 6,152 text areas, all pass. Lowest per wallpaper: Create 5.0, Chill 5.55, Four petals 5.63 (light and dark), Focus 5.7, Code 5.94, Game 6.18, Stream 8.84, Night 9.65.
- `check - before and after - 1536x816.jpg` (launched) and `check - before and after - 1280x720.jpg` (pre-launch): every wallpaper, old crop left, new crop right (Stream shown plain, from Round 32).

## Files

- README.md
- builder-patch.diff
- check - before and after - 1280x720.jpg
- check - before and after - 1536x816.jpg
- check - Stream plain and edge.jpg
- hero short/ (18 files: the 9 above as .avif and .jpg)
