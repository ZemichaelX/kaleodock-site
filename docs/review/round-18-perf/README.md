# Round 18: Scene-switch fps (blur, crossfade, restyle)

Owner's GPU result for PR #19 (2a03a5f): forced layout 0, but 47.8 to 52.4 fps, 1 to 4 long
tasks and 65 to 103 frames over 33 ms per 16 switches (idle 59.8). Backdrop-filter off gave
+3 fps; the switch frame's style and layout reached 37 to 45 ms.

Builds: **before** = 2a03a5f, **after** = this branch; production, signup card on.

## 1. Blur only where it shows (blurs-3410.txt, blurs-3411.txt, blurs.js)

Elements with a backdrop-filter, 1440x900 at the top of the page (CSS glass):

| | total | on screen | in the hero, on screen | off screen |
|---|---|---|---|---|
| before | 50 | 36 | 35 | 14 |
| after | 27 | 15 | **14** | 12 |

- The dock's tiles, widget chips and Edit sat on the dock's own blurred glass and blurred it
  again: they keep their tinted fill without the second blur (11 elements).
- The dock's 10 tooltips blurred at opacity 0: they blur only while shown.
- Glass in a section more than half a screen from the viewport (`data-far`, a second
  IntersectionObserver in Experience.tsx) drops its blur; it is back before it can be seen.
  The 12 left off screen are within that half screen (the Scenes desk under the hero) or the
  hero's own hidden duplicates.
- At rest the dock looks the same: at most 168 of 172,800 pixels differ by more than 8/255
  between the builds (worst 12/255, the live clock), `restshot.js`.

The 14 blurred in the hero: nav, Island pill, glass-style switch, launch card and its email
field, 4 trust chips, Scene keys, Scene hint, the dock glass and 3 desk widgets.

## 2. The crossfade

300 ms instead of 520 (CSS `.wall-in` and the WebGL engine's mix). Every blur over the
wallpaper re-blurs on each frame of the fade; the ease-out curve does most of its change
early, so it reads the same in about half the frames. At rest nothing changes. (A shared
pre-blurred layer was the alternative; it changes how glass over other glass looks.)

## 3. The switch restyle (timeline-*.txt, token-bench.txt, timeline.js, varbench2.js)

- Tokens written per Scene: --accent, --accent-ink, --kd-accent-chip, --kd-accent-on,
  --ink, --ink-rgb, --dg-bright, --lx, --ly, --hlx, --hly, --page, --page-ink,
  --page-ink-rgb and the desk lift. They are read deep in the page (--accent in 148 places,
  --ink in 193), so `@property` with `inherits: false` can't apply: their readers are
  descendants of the root. One token, --light-angle, had no readers: removed.
- Changing any inherited token on the root is one cheap pass over the rendered elements
  (token-bench.txt: an unused token costs about as much as --accent, a few ms here), the same
  for one token or eighteen. Parking already keeps hidden sections out of it.
- What was expensive: **two** heavy recalcs per switch. The token frame (about 700
  elements), then 70 ms later a second one (357 to 641 elements, 10 to 21 ms here) when
  React's Scene update committed: the legibility inks on the hero's text and glass and the
  dock's tone on `<html>`. Those are now written in the token frame from the precomputed
  lookup (no reads), for the Scene's own wallpaper; React's later writes find the same
  values (guarded, and the tone attributes are no longer removed and re-added between
  values). After: one heavy recalc per switch; the next ones are 60 to 130 elements.
- Settled legibility inks match the previous build for every Scene (legcheck2.js).

## Results (switch4x-css.txt, switch4x-webgl.txt; CPU 4x, 16 switches per run)

| | fps | long tasks | forced > 5 ms | frame style + layout |
|---|---|---|---|---|
| before, CSS glass | 16.7 to 19.3 | 32 to 50 | 0 | 3,889 to 4,252 ms |
| after, CSS glass | **24.4 to 28.3** | **21 to 26** | 0 | **2,670 to 3,036 ms** |
| before, WebGL | 2.4 to 2.6 | 47 to 51 | 0 to 1 | 1,514 to 1,914 ms |
| after, WebGL | 3.0 to 3.1 | 48 to 50 | 0 | 1,780 to 1,912 ms |

WebGL under SwiftShader at 4x is bound by software raster (3 fps), so it doesn't show
these changes; the owner's GPU decides. The removal of --light-angle came after these runs.

## 4. First paint: the headline was dark on the dark wallpaper (first-paint/)

**Where it came from: round 17b (the night pair), so it was already on #19, not from #20.**
A dark system gets Four petals at night, and the hero's `<picture>` picks it by media query,
so the wallpaper was right from the first frame. Its ink was not: the server HTML had no
tone attributes, and HeroCustomWall only marked the desktop light (`data-wall-ink`) once the
night pair's file had decoded after hydration. Until then the headline used the Scene's
dark ink. Measured on #19's head (2a03a5f), cache disabled, CPU 4x: the headline is visible
and dark on the dark wall from about 150 to 600 ms until 2.0 to 2.9 s at 1440 and 1920
(matrix-before.txt). There was also a cream frame (the page colour) before the hero painted.

**Fix**
- `heroBoot.ts`: a small script in `<head>` (root layout), home page only, before first
  paint. From `prefers-color-scheme` it sets on `<html>` the wall tone, veil, dock flag, the
  nav's clash glass and the wallpaper's own colour as the background (no cream frame), and,
  as soon as the parser reaches `.desktop` (a MutationObserver callback, which runs before
  the browser can paint it), `data-wall-ink` and `data-wall-top-veil`. Its values are built
  on the server from the same data HeroCustomWall uses (the Desktop Scene and the night
  wallpaper's measured tones).
- Server HTML: `.desktop` carries the light Desktop's `data-wall-top-veil`.
- HeroCustomWall leaves those attributes alone until the wallpaper store has read the saved
  picks and the scheme (`known`), and counts the night pair as on screen from the start (the
  `<picture>` shows it), not once decoded. Nothing changes at hydration.
- There is no saved Scene (the site always opens on Desktop), so the "saved" case is a
  saved wallpaper pick. It is not on screen at first paint: it fades in (400 ms) once
  decoded. Its ink used to change at the start of that fade, and the headline's own ink
  (data-leg-ink) only about a second later, when the legibility lookup settled: old ink on
  the new wallpaper meanwhile. Now the ink changes in the first frame past the fade's
  middle (its real progress, read per frame: the compositor runs the fade even while the
  page is busy), and the lookup decodes the picked wallpaper's grid on the spot, or clears
  the last wallpaper's ink until it can.

**Test** (firstframes.js, first-paint/matrix.sh): reload with the cache disabled and CPU 4x,
Chrome's trace screenshots (the Performance panel filmstrip), plus a probe injected before any
page script that logs every frame's headline colour, opacity and the wallpaper on top (the
screenshots are about 500 px wide: too small to tell dark text from a dark wall reliably).
FLASH = a visible headline with the wall's own tone.

| case (1440, 1920, 390) | #19 head, flash frames | after |
|---|---|---|
| light system, default Scene | 0, 0, 0 | 0, 0, 0 |
| dark system, default Scene | 12, 14, 46 | **0, 0, 0** |
| light system, saved dark pick | 3, 3, 2 | **0, 0, 0** |
| dark system, saved light pick | 21, 20, 42 | **0, 0, 0** |

Counts are frames before 6.4 s. At 390 they leave out the phones' Scene loop, which switches Desktop to Focus at
about 7 s in both builds: on a Scene switch the ink changes in the switch frame (round 16)
while the wallpapers crossfade for 300 ms, so the new Scene's ink shows over the old
wallpaper for part of the fade (8 to 11 probe frames at 4x, the same on #19). Not changed here.

Filmstrips: `first-paint/before-*.jpg` and `after-*.jpg` (11 frames from 0 to 4.5 s each).
Scene switches are unchanged (switch4x-before-after.txt, CPU 4x, 16 switches: #20 head
20.8 to 23.5 fps, with this fix 19.9 to 24.7 fps, forced layout 0 in both).

## 5. First paint: the nav and the logo (round 18b, owner's report)

**What it was.** On a dark system the nav's wordmark and links painted dark grey on dark glass
until hydration. The nav's ink is React's own (inline ink tokens, `data-leg-ink`, the logo's
colours), rendered on the server with the Scene's dark ink; its light ink came only from the
legibility reading after hydration. The boot's opaque "clash" glass never showed: the Glass
Clear rule outranks it. The logo was whole in the server HTML (an inline SVG, size reserved);
the "small orange bar" was its intro: started at hydration, it folded the fan flat (the last,
orange bar on top) and opened it over 0.72 s, on a main thread busy with hydration.

**Fix**
- `heroBoot.ts` sets `html[data-boot-nav="light"]` with the desktop's ink, and a `<style>` in
  `<head>` (HERO_BOOT_CSS) gives the nav, until then, exactly what TopNav renders over a dark
  wallpaper: `inkTokens("light")` (its glass is worked out from `--ink`), the paper wordmark and
  the Fan's dark variant. Built from the same tokens and colours (`inkTokens.ts`, `fanColors.ts`).
  Nothing React owns is written, so React never keeps a stale value.
- TopNav falls back to the desktop's ink (HeroCustomWall publishes it) until its own legibility
  reading is in, and drops `data-boot-nav` in the same commit its own ink is right (or at once off
  the hero or over the page). Before and after hydration the nav is the same picture (86 of
  82,560 pixels differ by more than 8/255 at 1440, none at 390).
- The intro starts at 70% open, not flat: the mark is whole in every frame.
- The parser can yield, and the browser paint, part way through the nav (seen once in 12 loads:
  the mark's first bar, no wordmark). Its contents show once its last child (`.nav-end`) is
  parsed; the glass shows from the start.
- A picked wallpaper's fade now runs on the main thread (`--wp-o`, a registered number):
  as a compositor animation it kept fading in frames where the text could not change ink yet
  (old ink on the new wallpaper for 100 to 300 ms at 4x). The ink changes in the frame the layer
  passes 50% opacity.

**Test** (firstframes.js, first-paint/matrix.sh, first-paint/summarize.py): cache disabled, CPU
4x, a probe read just before paint each frame (after the page's own rAF work). Nav flash = the
wordmark or a link under 3:1 against the nav glass composited over the wall; logo collapsed =
fewer than its five bars, or folded under 60 degrees. Frames before 6.4 s (the phones' Scene loop
starts at about 7 s). `nav-matrix-before.txt` (#19 head) and `nav-matrix-after.txt`:

| case (1440, 1920, 390) | headline | nav | logo |
|---|---|---|---|
| light system, default Scene, #19 | 0, 0, 0 | 0, 0, 0 | 4, 4, 5 |
| light system, default Scene, now | 0, 0, 0 | 0, 0, 0 | 0, 0, 0 |
| dark system, default Scene, #19 | 15, 21, 35 | 31, 28, 71 | 3, 2, 6 |
| dark system, default Scene, now | 0, 0, 0 | 0, 0, 0 | 0, 0, 0 |
| light system, saved dark pick, #19 | 3, 3, 3 | 59, 39, 32 | 4, 3, 5 |
| light system, saved dark pick, now | 0, 0, 0 | 0, 0, 0 | 0, 0, 0 |
| dark system, saved light pick, #19 | 24, 18, 37 | 22, 17, 37 | 4, 3, 7 |
| dark system, saved light pick, now | 0, 0, 0 | 0, 0, 0 | 0, 0, 0 |

Lowest nav contrast now 10.17:1 (#19: 2.6:1); the fan never under 63 degrees (#19: 0).
Full-size nav at first paint and hydrated: `nav-dark-1440.png`, `nav-dark-1920.png`,
`nav-dark-390.png`. Scene switches on a dark system (CPU 4x, 16 switches,
switch4x-dark-system.txt): #19 head 14.4 to 17.6 fps, now 24.4 to 25.1, forced layout 0.
