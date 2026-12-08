# Round 17: short screens

Owner: "Short screens: at 1366x768 the hero column runs into the Scene keys, and the Edit button sits outside the dock. Fix the layout so nothing overlaps from 1280x720 up, then re-run the contrast check there." And: "Keep Scene switching at round 15 levels."

Branch `r17-short`, from `round-17` (`f814fc3`). Production builds, Chromium (Playwright), `?nogl=1` (CSS glass) for the layout and contrast checks, deviceScaleFactor 1.

## What was wrong

**1. The hero column against the Scene keys.** Hero.tsx centres the column (headline, lead, launch card, pills) between the Island and the Scene keys, 16px clear of each, but never above the Island's clearance: when the column is taller than the room, it runs down into the keys. Round 14's short-screen CSS tightened the column under 860 and 780px tall, enough for a 1366x768 viewport (23px clear) but not for 1280x720 (the pills 16px into the keys).

A 1366x768 *screen* is the bigger problem: a maximised Chrome or Edge on it leaves a viewport of about 1366x641 (Windows 10 taskbar, tabs, address bar) to 1366x657. There the launch card ran 25 to 38px into the keys and the pills reached the dock. That matches what the owner saw at "1366x768"; a literal 1366x768 viewport had no overlap before this round.

**2. Edit and the dock.** I could not make Edit leave the hydrated dock in Chromium at any width from 1280 to 1600 (every Scene; dock sizes S, M and L; all three battery styles; Edit mode; magnification; with and without a page scrollbar; `dockfit.js`, `overlap.js`). The collapse rules' widths match the rendered widths to the pixel (every tray part, every widget chip, Wallpaper 48, Edit 73). Two real faults on the way there, both fixed:
- **Before hydration** the server lays the dock out for its 1440x900 guess. At 1280 wide that layout is wider than the dock, so Wallpaper and Edit sat 55px past its right end until the scripts ran (on a slow laptop, a second or more on screen). At 1366 it happens to fit.
- **A classic page scrollbar.** The site hides the page scrollbar only on mouse and trackpad screens (`(hover: hover) and (pointer: fine)`), so a touch-screen laptop has one, and the dock is laid out in the layout viewport while its budget was worked out from `window.innerWidth`. With Chromium's thin scrollbar (10px) the group gaps fell to 13px under the rules' 16px (`dockfit-scrollbar-before.txt`); a wider scrollbar, or a setup with less slack, could push Edit out.

If the owner still sees Edit outside the dock after this, a screenshot with the browser, zoom level and Windows display scale would pin it down.

## What changed

- `src/app/globals.css`, one block at the end, "Round 17: short screens" (unlayered, like round 14's, so it wins over the `md:` utilities; no earlier rule edited):
  - Under 860px tall: the launch card's price line takes the primary ink (contrast, below).
  - Under 760px tall: headline `min(clamp(56px, 5.84vw, 96px), 8.2vh)` (59px at 720), lead 17/24 (was 19/28), column gaps 14 and 10, card padding 14/16, the card's rows 12 apart.
  - Under 720px tall, from 1280 wide (the 768-tall laptop screens): the four pills stack beside the launch card, bottom-aligned (the desk widgets leave the room), headline 7.8vh; under 680px everything tightens once more (headline 7.2vh, lead 16/22, card padding 12/16, rows 10 apart, column gap 12).
  - Before hydration, the wide dock's app group may shrink and clips (`overflow-x: clip`), so the tray, Wallpaper and Edit sit where they stay.
- `src/components/playground/Dock.tsx`: the viewport hook also reports `room`, the root's `clientWidth`, and the wide dock's width budget (`barW`) uses it. Layout thresholds (wide from 1280, phone below 640) still use `innerWidth`, as the CSS media queries do. The values are read on resize and when the hook subscribes, never during render, so a Scene switch's render reads no layout.
- Not changed: Hero.tsx's placement maths (the column is measured and centred as before), the collapse table (the owner accepted it), phones, `heroLegibility.ts`, anything wallpaper.

## Overlap check

`scripts/overlap.js`: at each size, load the page at the top, wait for the Scenes hint, then for each Scene (Alt+0..7) read the boxes of the nav, Island, glass switch, the column's text block, launch card and pills, the Scene keys, each desk widget, the Scenes hint, the dock toast and the dock, and report every overlapping pair; then check that the dock's three groups, Wallpaper and Edit sit inside the dock's box. Overlaps before / after (`overlap-before.json`, `overlap-after.json`):

| Size | Desktop | Focus | Game | Stream | Chill | Night | Code | Create | What overlaps (before) |
|---|---|---|---|---|---|---|---|---|---|
| 1280x720 | 1 / 0 | 1 / 0 | 1 / 0 | 1 / 0 | 1 / 0 | 1 / 0 | 1 / 0 | 1 / 0 | pills x keys (16.3px) |
| 1280x800 | 0 / 0 | 0 / 0 | 0 / 0 | 0 / 0 | 0 / 0 | 0 / 0 | 0 / 0 | 0 / 0 | none |
| 1366x768 | 0 / 0 | 0 / 0 | 0 / 0 | 0 / 0 | 0 / 0 | 0 / 0 | 0 / 0 | 0 / 0 | none |
| 1440x810 | 0 / 0 | 0 / 0 | 0 / 0 | 0 / 0 | 0 / 0 | 0 / 0 | 0 / 0 | 0 / 0 | none |
| 1440x900 | 0 / 0 | 0 / 0 | 0 / 0 | 0 / 0 | 0 / 0 | 0 / 0 | 0 / 0 | 0 / 0 | none |
| 1536x864 | 0 / 0 | 0 / 0 | 0 / 0 | 0 / 0 | 0 / 0 | 0 / 0 | 0 / 0 | 0 / 0 | none |
| 1600x900 | 0 / 0 | 0 / 0 | 0 / 0 | 0 / 0 | 0 / 0 | 0 / 0 | 0 / 0 | 0 / 0 | none |
| 1920x1080 | 0 / 0 | 0 / 0 | 0 / 0 | 0 / 0 | 0 / 0 | 0 / 0 | 0 / 0 | 0 / 0 | none |
| 2560x1080 | 0 / 0 | 0 / 0 | 0 / 0 | 0 / 0 | 0 / 0 | 0 / 0 | 0 / 0 | 0 / 0 | none |
| 1366x657 (browser on a 768 screen) | 3 / 0 | 3 / 0 | 3 / 0 | 3 / 0 | 3 / 0 | 3 / 0 | 3 / 0 | 3 / 0 | card x keys (24.6px); pills x keys (3.4px); pills x dock (4.6px) |
| 1366x641 (browser on a 768 screen) | 2 / 0 | 2 / 0 | 2 / 0 | 2 / 0 | 2 / 0 | 2 / 0 | 2 / 0 | 2 / 0 | card x keys (37.8px); pills x dock (17.8px) |

Also 0 after, every Scene (`overlap-sweep.json`): 1280x740, 1280x760, 1280x761, 1280x780, 1300x730, 1366x700, 1366x720, 1440x720, 1536x720, 1600x720, 1920x720, 2560x720, 1920x800, 1680x1050, 1280x1024. No pair closer than 8px anywhere. The column's clearance above the keys after (Hero.tsx keeps 16): 18.6px at every 720-tall width, 17.6 at 1280x761, 23.4 at 1366x768, 22.1 at 1366x641, 52.9 at 1440x900, 127.2 at 1920x1080. At 1366x641 the Scenes hint stays hidden (it hides itself when it would touch something; same as before).

Dock with a page scrollbar (`scripts/dockfit.js`, `SCROLLBAR=1`, widths 1280 to 1600 every 16px, every Scene): smallest group gap 13px before, 16px after; Edit inside the dock in all 168 runs both times (`dockfit-scrollbar-*.txt`). Before hydration at 1280x720 (JavaScript off): Edit 55px past the dock's end before, 23px inside after (where it stays once hydrated).

**Unchanged sizes.** At 1440x900 and 1920x1080 every box the checker reads is identical before and after, in all 8 Scenes, and so is the layout at 1280x800, 1366x768, 1440x810, 1536x864, 1600x900 and 2560x1080 (at 1280x800, 1366x768 and 1440x810 the price line's ink is new, under 860px tall). Screenshot pixel diffs at 1440x900 and 1920x1080 (`scripts/pixdiff.py`) are 0.006 to 0.35% of pixels, in the Island's waveform, the Focus timer, the hint and the dock's app strip, the same parts and amounts as two runs of the old build against each other (0.004 to 0.23%). Phones (390x844): every box identical in all 8 Scenes.

## Contrast (`scripts/contrast.js`, round 16's checker with `VIEWPORT=`; matrix set, 63 runs: 8 Scenes and 6 hard wallpapers in Clear, Prism, Frost and Solid, plus the picker open)

| Viewport | Runs | Texts | Icons | Below (text 4.5, icon 3) | Lowest text | Lowest icon | Partly covered (skipped cells) |
|---|---|---|---|---|---|---|---|
| 1280x720 | 63 | 5008 | 1585 | **0** | 4.58 (chill / Solid: Solid Kaleo Dock desktop) | 3.16 (game / Clear: Dock) | 731 |
| 1366x768 | 63 | 5060 | 1597 | **0** | 4.58 (chill / Solid: Solid Kaleo Dock desktop) | 3.52 (create / Clear: Pinwall, running) | 775 |

The first pass at 1366x768 had 2 below: the card's price line, "$6.99 for the first 14 days after launch", at 4.32:1 on Desktop in Clear and Prism (`contrast/matrix-1366x768-first-run.json`). The old build fails the same two runs the same way (`ONLY='^desktop / (Clear|Prism)$'` on the base: 4.32 both), so it predates this round: at 768 tall the card sits over the Desktop painting's bright horizon, and secondary ink (72%) is too light there. Under 860px tall the price line now takes the primary ink; the second pass above has 0 below at both sizes. 1440x900 and 1920x1080 keep the secondary ink (unchanged). At 1280x720 the first and second passes are identical (0 below).

## Scene switching

No new layout work on a switch: the new CSS is static media queries (nothing in a switch changes which apply), and the dock's viewport is read on resize and once per mount, never in render. One fix on the way: the first version passed an inline subscribe function to `useSyncExternalStore`, so React re-subscribed, and read `clientWidth`, on every dock render; the layout-read count (round 16's `reads.js`, `switch-reads.txt`) caught it (9 to 11 extra reads per 8 switches), and the subscribe is module-level now (the extra reads are gone).

Chrome trace of 16 switches after a warm pass (`scripts/switchtrace.js`, `switch-trace-*.txt`), base / this branch, interleaved:

| Viewport | Layouts | Forced layouts | Style recalcs | Forced style recalcs |
|---|---|---|---|---|
| 1280x720 | 722, 718 / 718, 719 | 334, 333 / 336, 330 | 941, 975 / 944, 992 | 474, 484 / 472, 490 |
| 1440x900 | 705, 708 / 707, 709 | 330, 329 / 327, 332 | 936, 916 / 894, 915 | 459, 450 / 448, 465 |

The same counts within a few events; their times overlap run to run (in the files).

Long tasks per 16 switches (round 16's method, `scripts/switchperf.js`: headful, SwiftShader under Xvfb, interleaved; glass falls back to CSS here as in round 16). The machine was shared with other jobs (load average 6 to 8.5), so every frame is over 50ms for both builds and only the long-task counts compare:

| Viewport | Base | This branch |
|---|---|---|
| 1440x900, 6 runs each (`switch-ab.txt`) | 5, 8, 5, 5, 7, 4 (avg 5.7) | 4, 6, 7, 6, 6, 6 (avg 5.8) |
| 1280x720, 4 runs each (`switch-ab-1280x720.txt`) | 4, 8, 50 (an outlier with a 1.4s task), 9 | 6, 10, 10, 13 |

Within the noise of this machine at 1440x900. At 1280x720 the branch reads a little higher in this sample, but the trace counts above are the same, so I read it as load, not work; the owner's GPU check decides the fps.

## Builds

The overlap tables, screenshots and contrast passes ran on the build before the last Dock.tsx change (the module-level subscribe; see Scene switching), which changes when the dock reads the viewport, not what it lays out. On the final build I re-ran: `overlap.js` at 1280x720, 1366x768, 1366x641, 1440x900 and 1920x1080 (0 overlaps, every Scene), `dockfit.js` with a scrollbar from 1280 to 1440 (gaps 16 and up, Edit inside), the no-JavaScript check at 1280x720 and 1366x768 (Edit 23px inside), a live resize from 1920x1080 to 1280x720, 1366x768, 1600x900 and 1280x800 (Edit 23px inside, pills 19 to 40px above the keys), and all of the Scene switching measurements above.

## Screenshots

`short/<size>-<scene>-before.jpg` and `-after.jpg`, every Scene, at 1280x720, 1366x768, 1440x900 and 1920x1080, and at 1366x657 and 1366x641 (a browser on a 1366x768 screen). Taken by `overlap.js` (`SHOTS=`), 1.3s after each switch, `?nogl=1`.

## Scripts

All in `scripts/`, run against `next start` builds (port 3412 this branch, 3413 the base):
- `overlap.js`: the overlap check (`SIZES=`, `SHOTS=`).
- `dockfit.js`: the dock's group gaps and end at each width (`SCROLLBAR=1` for a page scrollbar).
- `contrast.js`: round 16's contrast checker, `VIEWPORT=1280x720`.
- `switchperf.js`: the Scene-switch long-task A/B (headful, under `xvfb-run`).
- `switchtrace.js`: layout and style events in 16 switches, from a Chrome trace.
- `pixdiff.py`: before and after screenshot diffs.

## Not done

- The owner's exact "Edit outside the dock" did not reproduce in a hydrated page here; the two causes found are fixed (above).
- Below 1280 wide on short screens (tablets in landscape) the column only gets the height-based tightening, not the pills move; not checked against the keys.
- Contrast was checked with CSS glass (`?nogl=1`), as in round 16; WebGL glass does not start under SwiftShader here.
- The wallpapers are being replaced in parallel; the contrast results are for the current ones.
