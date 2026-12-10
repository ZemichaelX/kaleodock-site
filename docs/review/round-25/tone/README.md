# Round 25: text tone, evidence

The contract is `docs/tone.md`. Before: `47deb0a` (round-25-docs at the start). After: this branch.
All runs on port 3415, `next build` + `next start`, headless Chromium.

## Scripts (`scripts/`)

- `measure.js`: contrast from screenshots. Glyphs hidden (`-webkit-text-fill-color`, icons
  `visibility`), the viewport shot, then every pixel in each target's line boxes scored with the
  computed ink composited over it; a target's score is the 5th percentile. The ink is read just
  before and just after the shot; when it changed in between (`straddle`, a tone change or its
  120 ms crossfade during the shot) the sample is scored with both and keeps the better.
- `tone-probe.js`: the cases (see its header). `compare.js`: before vs after tables.
- `shots.js` and `shotdiff.py`: full-page screenshots of every page, 1440 and 390, and their diff.

## Results

- `compare-static.txt`: the owner's three cases and the rest, before vs after.
  /wallpapers nav while scrolling: worst 1.00:1 (136 of 678 under) to 6.66:1 (0).
  /widgets nav over every desk, four sizes: 1.00:1 (162 of 1311) to 5.30:1 (0).
  Back to top over every section: 1.09:1 (58 of 356) to 7.01:1 (0).
  Phone menu: 1.31:1 (12 of 100) to 5.53:1 (0). First paint, 5 routes, light and dark: 1.12:1
  (60 of 440, the /widgets nav) to 10.2:1 (0); all 11 routes after: 0 of 872
  (`after/summary-firstpaint-all.txt`). The switch and pick rows in this file come from the
  first probe version, which read the ink and the shot at different moments; use the next file.
- `compare-transitions.txt`: the 8 Scene switches (WebGL and CSS glass) and a light-to-dark and
  dark-to-light pick, with the straddle-aware probe on both builds. Before: 240 of 1152 switch
  samples under, all in the WebGL run, where the canvas still showed the light wallpaper while
  the ink had turned light (the safety net fired under swiftshader). After: 0 under.
- `after/firstpaint-new.txt`: the round 25 first-paint probe, all cases ok.
- `perf/`: the owner's switch test (16 switches, CPU 4x, WebGL). Forced style/layout over 5 ms:
  before 1, 0, 1 (clear) and 1, 1, 0 (launched); after 0, 0, 0 and 0, 0, 0. This machine is
  loaded (fps 3 to 6 in both).
- `shots/shotdiff.txt`: before vs after full pages. The changes are the nav's protection fill on
  every page but home (rows 17 to 74), plus time-dependent widgets and wallpaper loading.
