# Kaleo wallpapers - Round 30 - Re-cut crops

New crops so each glass piece sits in open wallpaper, clear of every widget, the dock and text, at the sizes the site uses. Same pipeline as the round 23 pack: rendered from the 6144 masters (Scene 01) or the 5120 master (Violet nebula), AVIF 10-bit 4:4:4 (sRGB, full range, crf 18) with a JPEG fallback (quality 92, 4:4:4). The masters themselves are unchanged, so none are included.

The UI never moved. Every crop was solved against the real UI boxes measured on the site (round 20 rule), with a 16 px gap at desk size.

## Files and where each goes

Build input = the name `scripts/wallpapers-build.mjs` reads in the pack's `scenes/<scene>/` folder (copy the JPEG there under that name).

| Folder / file | Size | Site use | Build input |
|---|---|---|---|
| hero 1440 / Focus - 01 - Sage stones - hero 1440 | 2880x1800 | Focus hero, 768 to 1599 wide. Replaces `scenes/focus/hero-1440-*` | `focus-hero-1440x900@2x.jpg` (replace) |
| desk / Game - 01 - Red blades - desk | 2560x1440 | Seven moods desk (and every other desk mock that shows Game). Replaces `scenes/game/desk-*` | `game-desk-1280x720@2x.jpg` (replace) |
| desk / Stream - 01 - Lime discs - desk | 2560x1440 | Same, Stream. The old crop also touched the moods UI | `stream-desk-1280x720@2x.jpg` (replace) |
| desk / Code - 01 - Glass cubes - desk | 2560x1440 | Same, Code. The old crop also touched the moods UI | `code-desk-1280x720@2x.jpg` (replace) |
| try it desk / <Scene> - 01 - ... - try it desk (7) | 2560x1440 | NEW use: the Try it desk (TourStage), all four chapters, 640 wide and up | `<scene>-tour-1280x720@2x.jpg` (new) |
| set up strip / <Scene> - 01 - ... - set up strip (7) | 600x192 | NEW use: Set up in a minute, step 3 strip (SceneMock), 300x96 and 250x84 | `<scene>-strip-300x96@2x.jpg` (new) |
| desk phone / Code - 04 - Violet nebula - desk phone | 1074x2196 | NEW: Home widgets desk under 640 wide (358x732 at 3x) | nebula deskphone (new) |

## Code changes for the Builder

1. Try it: a new `tour` crop per Scene. In wallpapers-build.mjs add `-tour-1280x720@2x.jpg` with the desk ladder (640 1280 1920 2560), write `tour-<w>`, and list it in wallFiles.ts. TourStage's Wallpaper uses `tour-<w>` instead of `desk-<w>` from 640 wide up (phones keep `deskphone`). Seven moods and the other desk mocks keep `desk-<w>`.
2. Set up step 3: a new `strip` crop per Scene, widths 300 and 600 (`strip-300`, `strip-600`). SceneMock's background becomes the strip, center / cover, 1x and 2x, in place of `wallpaperCss(scene, "card")`. The Desktop Scene keeps its card.
3. Violet nebula: add `deskPhone: [358, 716, 1074]` to code-violet-nebula (made from this file, Lanczos). deskSrc already picks deskphone under 640 wide; at 390 x 3 it takes 1074.
4. Focus hero 1440 and the Game, Stream and Code desks: same names as now, just rebuild.

I tested all of this on a local copy of round-25-docs (not committed).

## Checks

Checked in a browser at 1280x720, 1280x800, 1366x768, 1440x810, 1440x900, 1536x816 and 1536x864 at 1.25x (hero), at 1440 (Seven moods, Try it all chapters, Set up) and at 390 (Set up, widgets desk). Measured with no scrim (text shown against text hidden, worst 5% of each text box): 939 text areas in 29 views. All text that sits on the wallpaper or on glass over it passes 4.5:1. Lowest: hero 4.59, Try it 4.58, Set up 4.66, Seven moods 7.46, widgets desk 10.42. One item fails on its own solid fill, not the wallpaper: the bell badge "3" (4.25 on Chill in Try it, 3.52 in the small Set up dock). That's a badge colour fix, not a crop fix.

## Not solved here

- Try it, Edit chapter: the Build your dock sheet covers the middle of the desk, so any piece sits under it while the sheet is open.
- Focus hero below 1280 wide (1024x768, tablet portrait): the 1440 crop serves 768 to 1599 and the layout there puts the widget column where the stones are free at 1280 and up. One crop can't serve both; a separate crop for 768 to 1279 would fix it.
- Phone desks (deskphone, 358x520) were not re-checked in this round.
