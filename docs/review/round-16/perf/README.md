# Round 16 performance

Same method as round 15: production builds side by side, interleaved runs, 1440x900, Chromium with SwiftShader (software GL) under Xvfb on a 4-core container. Round 15 is `28fdf05` (port 3204), round 16 is `round-16` (port 3202). Software rendering makes frame times meaningless here (every frame is over 50 ms for both builds), so the comparable number is long tasks. Frame rate on a real GPU still needs the owner's check.

## Scene switching (Alt + 1..7, 0, twice, 1.2 s apart, after a warm pass)

Long tasks per run (max duration in ms):

| | runs | long tasks | max |
|---|---|---|---|
| Round 15 | 4 | 0, 0, 1, 3 (avg 1.0) | 59 |
| Round 16 after the CSS prune | 4 | 2, 0, 2, 1 (avg 1.25) | 79 (first run), then 57, 51 |
| Round 16 before the prune | 6 | 2, 5, 3, 4, 5, 7 (avg 4.3) | 77 |
| Round 15, same session | 6 | 1, 1, 1, 3, 2, 5 (avg 2.2) | 62 |

Files: `switch.txt` (before prune), `switch-after-prune.txt`.

### What the long tasks are
`loaf.txt` (Long Animation Frames): every long frame is a React commit from the scheduler (MessagePort) with forced style and layout inside it, about 18 ms in round 16 against about 10 ms in round 15. The layout reads themselves are the same in both builds (`reads.txt`: 1,369 against 1,395 reads per pass, mostly Framer Motion's layout measurement), so the extra cost was style recalculation, not more reads.

Bisect (`switch-dockonly.txt`, `switch-bisect.txt`): the dock branch alone, the widget frame alone and the face migration alone each match round 15. The cost came from the merged CSS: a full style recalc on Home took 19.5 ms against 17 ms. Removing the rules for 238 classes that nothing uses any more (the old widget previews and earlier page pieces) took `globals.css` from 11,507 to 9,408 lines and the compiled CSS from 314 KB in round 15 to 277 KB. Full-page screenshots of every page at 1440 and 390 match before and after the prune, apart from lazy-loaded images.

## Scroll (Home, top to bottom, `?nogl=1`)

| | long tasks per run |
|---|---|
| Round 15 | 22, 2, 0 |
| Round 16 | 0, 0, 0 |

File: `scroll.txt`. Frame p50/p95 swing with machine load in both builds (17 to 50 ms p50) and are not comparable here.

## Idle
The dock branch's idle check (`../dock/perf-idle.txt`): identical to round 15, only the Island waveform runs, `requestAnimationFrame` 3 calls in 3 s.

## Scripts
`switchperf.js`, `scrollperf.js`, `loaf.js`, `reads.js`, `style.js` (run under `xvfb-run -a -s "-screen 0 1920x1200x24"`; ports 3202 and 3204).

## After the owner's review fixes (hero desk cards on the frame, dock legibility per part)

The machine was busier in this session, so round 15 itself measured 2.5 to 3.0 long tasks per pass (1.0 earlier). Against the build the owner measured on a GPU (`0cdce14`: 58 to 59 fps, 0 to 1 long tasks per 16 switches), side by side:

| A/B, 4 interleaved runs each | before | after |
|---|---|---|
| `0cdce14` (owner's GPU test) vs current | 1, 5, 7, 7 (avg 5.0) | 4, 10, 4, 7 (avg 6.25) |
| before the legibility merge (`65b461c`) vs after | 7, 6, 6, 5 (avg 6.0) | 3, 5, 4, 5 (avg 4.25) |

Within the noise of this machine, no regression from the review fixes. The legibility measurement runs at idle (about 5 ms per pass in `loaf.js`). Scroll after the fixes: 0, 1, 0 long tasks (`scroll-review-fixes.txt`). Files: `switch-review-fixes.txt`, `switch-ab-leg.txt`, `switch-ab-herodesk.txt`.
