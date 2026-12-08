# Round 17: the new wallpapers

Branch `r17-walls`, based on `round-17` (f814fc3). Builds compared: round-17 base (f814fc3, port 3410) and r17-walls (port 3411), production builds (`next build`, `next start`).

## Files

`scripts/wallpapers-build.mjs <pack dir>` derives everything from the owner's pack (the 5120 masters stay out of the repo):

| Use | Source in the pack | Widths (AVIF q60 and WebP q85) |
|---|---|---|
| Hero 1440 crop (default, 16:10 and taller) | `*-hero-1440x900@2x` | 768, 1280, 1440, 1920, 2560, 2880 |
| Hero 390 crop (phones, under 768 wide) | `*-hero-390x1000@2x` | 390, 780 |
| Hero 1366 crop (Desktop only) | `*-hero-1366x768@1x` | 1280, 1366 |
| Hero 1920 crop (Desktop only) | `*-hero-1920x1080@1x` | 1440, 1920 |
| Hero 2560 crop, 21:9 (Desktop only) | `*-hero-2560x1080@1x` | 1920, 2560 |
| Hero 4K (Desktop only) | `*-3840x2160` | 2560, 3840 |
| Scene desks | `*-desk-1280x720@2x` | 640, 1280, 1920, 2560 |
| Phone desks | `*-desk-phone-358x520@2x` | 358, 716 |
| Gallery full size | 16:9 master | 1280, 1920, 2560 |
| Thumbnail 480 x 300, swatch 192 x 120 | 16:9 master | one size each |

Plus a 24 x 15 blurred placeholder and the average colour per wallpaper (in `src/lib/wallFiles.ts`). Glass sunrise is derived the same way from the repo's own painting (`public/painted/hero/glass-sunrise*.webp`, hero 1440 and 390 only).

Layout: `public/wallpapers/scenes/<scene>/` and `public/wallpapers/desktop/<four-petals-light|four-petals-dark|glass-sunrise>/`, 377 files, 8.8 MB in all. Every URL carries `?v=<hash of the wallpaper's files>` and `/wallpapers/*` is served with `Cache-Control: public, max-age=31536000, immutable` (next.config.ts), so a Scene switch never asks the server again.

Hero at 1440 (the 1440 x 900 crop at 1440 wide):

| | AVIF | WebP |
|---|---|---|
| Four petals (Desktop default) | 11.4 KB | 21.9 KB |
| Four petals at night | 8.9 KB | 18.2 KB |
| Glass sunrise | 12.5 KB | 26.1 KB |
| Focus, Game, Stream, Chill | 7.8, 13.5, 15.5, 9.1 KB | 14.6, 33.6, 30.6, 18.9 KB |
| Night, Code, Create | 12.4, 19.0, 18.5 KB | 26.7, 37.6, 35.3 KB |

The largest file is the Desktop 4K at 3840: 58 KB AVIF, 136 KB WebP. No visible banding at q60 / q85 with contrast stretched 3x (checked on Night's gradient sky).

## Hero delivery

- First paint: a `<picture>` (HeroSceneWall.tsx) with one band per crop, AVIF then WebP, chosen by media query (first match):
  `390` up to 767 wide; `2560` at aspect 2:1 and wider; `4k` at 16:9 from 2400 wide, or from 1600 wide at 1.5x density and up; `1920` at 16:9 from 1600 wide or at 1.2x and up; `1366` other 16:9; `1440` everything else. `sizes` is 100vw (160vh where the 16:10 crop is cut at its sides). The 4K is chosen only for large screens: 2400 CSS px wide, or a 1600+ wide screen at 1.5x and up (a 1920 screen at 2x gets 3840).
- One preload per band (AVIF, `imagesrcset`/`imagesizes`, `fetchpriority="high"`), with media queries that never overlap, so only the matching file is fetched. Checked: at 1440 x 900 the page fetches `four-petals-light/hero-1440-1440.avif` once; at 390 (3x) `hero-390-780.avif` once.
- Shown at once (no fade on first paint), over the blurred placeholder and average colour.
- The engine draws the very file the picture chose (its `currentSrc`), read from the HTTP cache (`fetch(..., { cache: "force-cache" })`): `netcheck.js` shows it as a disk-cache hit, no second download. Textures are kept at the canvas's own size (a 2x screen's 2880 file becomes about 1960 wide).
- The Scenes' files are picked in script with the same media queries (wallImages.ts), fetched and decoded at idle one per idle slice after the Desktop's has loaded (`img.decode()`), then handed to the engine (heroWalls.ts). A switch shows an already decoded file.
- Everything else is lazy: desks, cards, thumbnails, swatches (`loading="lazy"`, `decoding="async"`, or CSS backgrounds of elements below the fold).

## LCP (before = f814fc3, after = r17-walls)

Playwright PerformanceObserver (`largest-contentful-paint`), cold context per run, CPU throttled 4x (CDP), builds interleaved. 1440 x 900 at 1x; 390 x 844 at 3x, mobile emulation. The LCP element is the hero's text in both builds (the headline line at 1440, the lead at 390): Chrome doesn't take the full-viewport wallpaper as the LCP candidate in either build.

The machine was shared with another session's browser tests for most of this (load average 4 to 9 on 4 cores), so single runs swing by 100 to 300 ms. Every set I ran:

| Set | 1440 before | 1440 after | 390 before | 390 after |
|---|---|---|---|---|
| 5 runs (`lcp-ab.txt`) | 636 | 620 | 580 | 696 |
| 3 runs, network 10 Mbps / 40 ms (`lcp-ab-net.txt`) | 840 | 772 | 676 | 676 |
| 7 runs (`lcp-final.txt`) | 632 | 620 | 488 | 536 |
| 5 runs, first session (not saved) | 688 | 560 | 524 | 500 |
| 11 runs, 390 only, FCP too (`lcp390-11.txt`) | | | 448 (FCP 420) | 460 (FCP 388) |

Medians, ms. 1440: no regression in any set. 390: mixed, from 24 ms faster to 116 ms slower between sets on this loaded machine; the largest sample (11 runs each, interleaved) has them level (448 against 460, FCP 420 against 388). A clean re-run on a quiet machine or Lighthouse on the Vercel preview would settle the 390 number.

## Scene switching

`switchperf.js` (round 16's, Alt + 1..7, 0 twice after a warm pass, 1.2 s apart), xvfb, SwiftShader, headless false. SwiftShader is a software renderer, so the safety net turns WebGL off (`glass: css`) unless forced. One change to the script: it no longer routes the weather API, because Playwright turns the HTTP cache off for a page with routes, which made every switch download its wallpaper again.

Long tasks per 16 switches (frames p50):

| Run | before | after |
|---|---|---|
| CSS glass, 4 pairs (`switch-final-css.txt`) | 4, 6, 7, 10 (avg 6.8; p50 767, 550, 983, 1067) | 18, 8, 14, 12 (avg 13; p50 683, 517, 733, 650) |
| CSS glass, 4 pairs earlier (`switch-ab2.txt`) | 6, 8, 10, 6 (avg 7.5) | 11, 16, 5, 10 (avg 10.5) |
| WebGL forced, 2 pairs (`switch-final-webgl.txt`) | 41, 49 (every frame is long on SwiftShader) | 53, 58 (more frames: p50 833 against 933 to 1050) |

What this says, honestly: on this machine the new build draws more frames per switch (frame p50 and p95 are lower in every pair) and records more tasks over 50 ms. Under CSS glass the main thread is idle about 89% of the measured time in both builds and the JavaScript self time is the same (`prof.js`: 13.0 s idle and 1.0 s "program" in both; the heaviest stack in both is Framer Motion's layout read). Hiding the hero's wallpaper images entirely does not change the long-task count (`switch-heroimg-bisect.txt`: 11, 13, 7 with them against 12, 10, 14 without), so the extra long tasks are not the wallpaper layers. Total LoAF blocking time is lower after (`loaf3-css.txt`: 47 and 56 ms against 64 and 93 ms). Round 15's 58 fps and 0 to 1 long tasks were measured on the owner's GPU; that check is still needed, this environment can't show it.

### LoAF in switch frames (WebGL forced, after every texture is uploaded)

`loaf2b.js` (round 16's `loaf2.js`, plus a wait until each canvas has all eight textures). Script entries in the long frames of 16 switches, after: the React commit (MessagePort), the keydown handler, the dock's timers, the per-second tick: the same entries as before. No image decode, no sampling, no layout reads of ours.

Found and fixed on the way (`loaf2b-ab.txt` against `loaf2b-ab2.txt`): the hero's gutter glow drew each new Scene's thumbnail into a canvas and read it back (`toDataURL`) at idle. Under WebGL that readback waited behind the canvas's frames: 12 s of `IdleRequestCallback` in the switch frames on SwiftShader (max 2.9 s). The glow now uses the build-time blurred copy; after the fix `IdleRequestCallback` is 17 ms and 131 ms in the two runs (the remaining idle work is other idle jobs finishing on a loaded machine).

## Legibility

Every Scene wallpaper is now a file, so its luminance grid comes from the file at build time (`scripts/wallpaper-luma-fine.mjs` writes `src/lib/wallLumaFine.ts`: one grid per wallpaper and hero crop, cells about 32 px of the viewport the crop was made for, 24 px on the phone crop). `heroLegibility.ts` loads them once at idle (a separate chunk) and keys each wallpaper by the crop the screen shows (`wall:focus:1440`). A switch still only reads the lookup. `wallLumaData.ts` (desktop widgets' ink) and `wallpaperTones.json` plus each Scene's `wallTone`/`wallColor`/`wallVeil`/`topVeil` are regenerated from the files too (`wallpaper-tone.mjs` no longer needs a browser). Measured tones match the pack's README: Focus, Chill, Create and Four petals light; Game, Stream, Night, Code and Four petals at night dark.

## Contrast at 1280 x 720 and 1366 x 768 (after merging round-17's short screens)

The short-screens checker (`../scripts/contrast.js`) as `perf/contrast-walls.js`, with the Desktop set's other two (Four petals at night, Glass sunrise) as the picks on Desktop in place of the old painted hard cases, Clear glass, CSS glass (WebGL off), on the merged build: every Scene, the two picks, and the picker open over them and over Blue window. 13 runs per viewport, 0 texts or icons below 4.5:1 / 3:1 in all 26 (`perf/contrast-1280x720.txt`, `perf/contrast-1366x768.txt`). Lowest: Focus text 4.59:1, Chill 4.69:1, Create icon 3.52:1. Prism, Frost and Solid were not run (about a minute per run on this machine).

## Screenshots

`before-*` (f814fc3) and `after-*` (r17-walls), JPEG:
- every Scene at 1440 x 900 and 390: `*-1440-<key>-<scene>.jpg`, `*-390-<key>-<scene>.jpg`
- /wallpapers: `*-wallpapers-top.jpg`, `*-wallpapers-desktop.jpg` (the Desktop set; the base has none, so its shot is the page from the top), `*-wallpapers-scenes.jpg`
- Edit tray and its Scene swatches: `*-1440-edit-tray.jpg`, `*-1440-edit-mode.jpg`; the dock's picker: `*-1440-picker.jpg`
- the other places Scene wallpapers show: `*-scenes-cards.jpg`, `*-scenes-desk.jpg`, `*-tryit.jpg`, `*-everyday.jpg`, `*-styles.jpg`, `*-widgets-teaser.jpg`, `*-widgets-page.jpg` (1440 and 390)

Screenshots were taken with WebGL off (SwiftShader), so the glass is the CSS glass.

## Scripts here

`perf/`: `lcp.js`, `lcp390.js`, `switchperf.js`, `loaf2b.js`, `loaf3.js`, `prof.js`, `netcheck.js` (which files go over the network), `reval.js` (does a switch ask the server), `shots.js`, `sections.js`, and their outputs.
