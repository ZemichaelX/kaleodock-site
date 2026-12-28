# Guard rails: contrast, overflow and tone lint

Round 25. Three checks run on every PR (`.github/workflows/site-checks.yml`).

## 1. Contrast and overflow (`scripts/contrast/run.mjs`)

What it visits: every route the app has (`routes.mjs` reads `src/app/**/page.tsx` and
expands `/docs/[guide]` from `src/content/docs/*.mdx`; `/dev/*` is skipped), at 1440x900,
1536x816, 1920x1080, 1366x768 (round 32: the most common laptop screen) and 390x844, in Light
and Dark system themes, before launch and after
(`?checkout=1`, which `CHECKOUT_SWITCH_ALLOWED` honours on every non-production build,
CI included). CPU 4x slower and the cache off (CDP), from a fresh browser context per job.
Pages load with `?glassdebug&glassguard=off`, so the WebGL glass runs on the software GPU
(`--use-angle=swiftshader`); `--nogl` runs the home page on the CSS glass path instead.

Tablets (KD-383): the home page's Scene switches at 1024x768 and 820x1180, Light, before launch
(`TABLET_SIZES`), for the hero's tablet crops and its upright layout. `--size` takes only the sizes
listed here.

Nothing judged fails (KD-383): an unknown `--size`, options that match no job, a job that measured
nothing and a merge with no jobs or no measurements all exit 1 with a line that says why.

Jobs (one fresh context each):

- `page`, every route: frames from the first contentful paint until the page settles, then
  the whole page in scroll steps of 60% of the viewport (a frame 50 ms after each step and
  one when the DOM has settled, so lazy sections mount). At 390 also the sideways-scroll
  check and the phone menu (`.topnav-menu`) open.
- `scenes`, home: all 8 Scene switches (Alt+1 to Alt+7, then Alt+0), a frame every 50 ms
  for 800 ms after each key, and one settled.
- `hero`, home: the wallpaper picker open, a light pick, a light-to-dark pick and a
  dark-to-light pick (the lightest and darkest thumbnails in the picker, by their pixels),
  each with frames for 800 ms; the Edit overlay opening and closing; the Control Center,
  Calendar and Notifications flyouts and the phone menu open and closing.
- `scenes-reduced`, home, 1440, before launch (overnight round): the Scene switches with
  reduced motion on, light and dark.
- `tour`, home, before launch (round 32): the Try it desk's Scene crossfades on every pair its
  autoplay plays (Code to Game, Game to Night, Night to the Desktop, the Desktop to Code, and
  the chapter loop's Code to the Desktop). The autoplay is paused first and the keys pressed,
  and each crossfade is frozen where the new wallpaper paints 25%, 50% and 75% of the desk
  (the incoming layer's opacity, `[data-xfade-wall]`), then settled. A failure there is
  counted: the Try it desk has no crossfade window, its dock and keys hold their ratio through
  it (tour/TourStage.tsx, useDeskProtection).

How a frame is measured (`probe.js` in the page, `analyze.js` in a separate page):

1. Freeze: running animations and transitions are paused, rAF callbacks and timers are
   held and the page clock stops (so "50 ms later" is 50 ms of the page's own time). The
   freeze lands in a task right after a rendered frame (round 25b, see below).
2. Collect every visible text element (an element with its own text, its line boxes from a
   Range, clipped by the viewport and overflow ancestors, with parts covered by another
   element dropped by hit testing; round 32: and by a `clip-path: inset()` on an ancestor,
   as Before and after's halves have while the divider moves) and every glyph icon (an inline `svg`, 6 to 48 px,
   inside a control). Text fields count with their value or placeholder.
3. Screenshot. Then make all text and the collected icons transparent and screenshot
   again: the background. Text goes transparent through `-webkit-text-fill-color` (not
   `color`, so no colour transition starts and one in flight is left alone), icons through
   `visibility`. The probe's rules sit in a cascade layer declared first in `<head>`, so
   their `!important` beats any page rule, Tailwind's layers included.

   Occlusion (step 2) hit-tests with `elementsFromPoint` while pointer events are forced
   on and `inert` is lifted, in the same task (nothing is painted that way): the topmost
   thing at the text that paints (a background, a backdrop filter, an image, its own text)
   and is not the element or its control hides it. So a closing (inert) tray, a scrim or a
   pass-through overlay counts.
4. Restore and check the page did not change between the shots (a MutationObserver
   count, and the collected elements' computed ink and opacity, which a stylesheet that
   lands mid-frame changes without a DOM mutation); a frame that moved is retaken up to
   twice.
5. Per element: the background is the second shot's pixels within 3 px of its glyphs
   (the pixels that changed between the shots), inside its boxes. The ink is
   its computed colour composited with its opacity chain over each background pixel; the
   ratio is the 10th percentile worst pixel. Under a blend mode or filter, for gradient
   text and for multi-colour icons, the ink is the most extreme glyph pixel of the first
   shot instead. Both numbers are in the JSON (`ratio`, `pxRatio`).
6. Fails below 4.5:1, or 3:1 for display text (24 px and up, or 18.66 px and bold) and
   icons. The CPU throttle is lifted while a frozen frame is measured.

Not measured, and why (counted in every job's `excluded`):

- `hidden`: `display: none`, `visibility: hidden`, or `checkVisibility()` false.
- `faded`: opacity chain, or ink alpha times the opacity chain, below 0.1 (an element fading
  in or out that is not yet visible, or transparent ink).
  Anything at 0.1 and above IS measured, so mid-fade frames can fail.
- `offscreen`: no part of its boxes inside the viewport and its clipping ancestors.
- `cut` (KD-423): an icon, or a single line of text, that the window's edge (not anything else on the page) cuts so that less than half of its height is inside. It is judged in the frames where it is whole. An element that is cut in every frame it shows and never judged fails the job: `NOT JUDGED`, named in the log. Each job's `cutElements` in report.json lists them, with whether they were judged. (A 5 px strip of the Before and after dock's bell at the bottom edge read its red unread badge as background: 2.53. With too light an ink on purpose, the bell still fails at 1.05 to 1.15 in the frames where it is whole.)
- `occluded`: something else is on top of it (hit test at its boxes), e.g. page text
  under an open menu sheet or a dialog's scrim.
- `notPainted`: no pixel of its boxes changes when its ink is removed (masked, clipped by
  `clip-path`, or transparent ink).
- Images (`<img>`): the dock's app icons are the apps' own logos (logotypes are exempt
  from contrast rules) and the rest are wallpaper thumbnails and pictures, not glyphs.
  For the same reason a few inline svg pictures are skipped (`LOGOS` in probe.js): the
  Kaleo fan mark in the nav (it also plays an intro animation), the Windows mark on the
  Start button, the services' brand marks in the widget frame (`svg.wf-logo`: Gmail,
  WhatsApp, Stripe, the inline twin of the dock's `<img>` app logos), and two kinds of
  full-colour pictures that are images, not glyphs: the Fluent Emoji in the Emoji widget
  (`svg.wf-emoji`), the weather illustrations (`svg.weather-glyph`) and the widgets' key
  art (`svg.wf-art`, a game's cover, a track's album art). Other multi-colour
  svg icons inside controls are measured, by their most extreme pixels. The "Kaleo Dock"
  wordmark is text and is measured.
- Generated text (`::before`/`::after` content) is not separately measured (its pixels
  fall inside its element's box only when the element has text of its own).

Round 32: text on an opaque fill of its own (a badge, a chip, a pill: the text itself or up to
two parents up, alpha 90% or more, no image; `backingOf` in probe.js) is judged against that
fill: the 3 px band round its glyphs is cut to the fill's rounded box, 1 px in from its
anti-aliased edge. Small text in a small fill otherwise reached past the fill's rim (the bell's
7.5 px "3" in an 11 px badge, the dock drawn smaller while editing at 1366: 3.26:1 on the rim
and the glass beyond it; 7.12:1 on its own fill).

Round 33: when that fill is fully opaque and the text is at full opacity, the ratio is the ink
against the fill's colour, not its pixels (the report's bg is the fill). The fill moves with the
text, so on screen the pair never changes; but while a panel is still moving on the compositor
(the Edit tray's open spring) the box read in the page and the pixels in the screenshot can be a
frame apart, and the band took in the glass beside the chip: the Edit tray's Calendar chip "Sat"
(#F4F1EA on #2A5BBA, 5.59:1) read 4.39 in the opening frames, three runs in a row. A fill under
full alpha, or text that is fading, keeps the pixel reading.

Decorative pictures (`aria-hidden` dock pictures, widget art) ARE measured: their text is
visible, and it is exactly what the tone system has to get right.

Measured, but a failure is not counted (round 25b; each counted in `excluded` under its
name, and listed in the summary's "Not measured" line):

- No crossfade exemption (#31, 2026-12-22). Every frame of a wallpaper crossfade counts. Frames
  where the new wallpaper painted 25% to 75% of the hero were once left out, and that hid a real
  bug: a light-to-dark fade is mid-grey there and no ink reads (2.33:1 on a real Focus-to-Desktop
  switch). The crossfade scrim (`.hero-xfade`, src/lib/glass/cssXfade.ts) now holds the ink
  through it. Each Scene switch that changes the tone needs its own sample in the middle of
  its visible fade (jobScenes), or that switch fails, so a clock that skips a fade fails rather
  than passes. While the page runs between samples, a frame slower than 16.7 ms on the runner
  counts as 16.7 ms for the page, as on a visitor's 60 Hz screen (probe.js, `K.cap`, `onFrame`):
  the page's clock is a frame clock (performance.now, rAF timestamps and timers move 16.7 ms per
  rendered frame);
  the hero's own animations (`#top`, whether started by script or by a class) are paused and
  stepped one frame at a time; other animations move by their timeline's 60 Hz share.
  An action (a Scene key, a wallpaper pick) and the freeze after its first frame happen in one
  call in the page (`K.runFor(0)` in the same evaluate, helpers.js), never in two: between two
  calls the page runs on for as long as the runner takes to answer, and on a slow runner a
  250 ms fade was over before the first look (CI on 507e2c8, shard 38).
- `fading`: text and icons in their own fade or roll, at any opacity, for the length of it
  (orchestrator, #31, 2026-12-22): an element in the middle of a finite opacity fade (a CSS
  transition or animation, or a Web Animation, on `opacity`, held below 0.98; or an inline
  opacity a script moves frame by frame, as Framer Motion does, seen as an inline opacity below
  1 that changed between two samples), with its ancestors; or text moving with a finite transform
  animation inside a box that clips it (a digit rolling in its slot). The text goes with its own
  panel, caption or slot; once the animation ends it is measured at rest. A loop (a pulse) is not
  a fade, a translucent style that does not move is measured as before, and text at full opacity
  over a changing wallpaper is never exempt.
- `unconfirmed`: a failing frame is shot again (ink on, ink off) before it counts; the page is
  frozen, so a real failure reads the same in both pairs. An item that passes in the second pair
  (an ink-off shot that lagged a commit, such as a badge mounting) is listed with its frame and
  both readings (`UNCONFIRMED` in the log, its own section in the summary), never dropped
  silently. The job fails when one element is unconfirmed on two frames or more, or when it has
  more than 3: a real one-frame bug that shows only some of the time is what the check is for
  (#31). An item the second pair cannot read (no glyph pixels differ between its shots) is never
  a pass and never a blank: it is unconfirmed with the reason read from the page (`K.why`: gone
  from the page, its visibility, the opacity of it and its ancestors with any animations on them,
  how far it moved since it was collected), and counts toward the same limits. A first pair that
  stayed unstable after its retakes is marked so. A failing frame also logs, under `UNDER`, the
  element stack at each failing item's centre.
- Stable pairs: a pair of shots is retaken (up to three times) when the page's DOM changed between
  them, an item's computed ink, opacity or visibility changed, or (#31) an item moved by a pixel
  or more: an item sliding between the shots reads its ink in one place and its background in
  another.
- Icons measured: glyph icons inside a control, and (KD-015) icons drawn over a text field (named
  after the field). An item none of whose pixels change by 32 between the two shots is "not
  painted", unless its ink is known from its styles and reads under 1.5:1 against the background
  shot in its boxes: that is a near-invisible glyph, and it counts (measured from styles).
- `inactive`: text and icons of a disabled control (`:disabled`, `aria-disabled="true"`).
  WCAG 1.4.3 sets no contrast requirement for an inactive component.

How the background is read (round 25b corrections):

- An action (a key, a click, a pick) is frozen after the first frame it renders, so `@0ms`
  is that frame (a freeze in the action's own task held a transition the compositor had
  already run: an Edit tray gone from the screen while its style still said it was there).
  When the freeze pauses an animation whose start time has not resolved yet (a transition the
  action started in that frame), the compositor keeps showing its own running copy until a
  style change reaches it: the first shot showed the tray gone, the ink-off shot showed it
  back, and the icons were judged as wallpaper on tray glass (1.1:1). Such a frame first goes
  through the ink-off style and a throwaway screenshot, so both shots show the paused frame.
  With `--frames` the ink-off shot is saved beside each failing frame (`-bg.png`).
- A frame is frozen in a task right after the browser rendered it, not inside its animation
  callbacks: frozen from inside them, the page's own callbacks for that frame were held while
  its CSS animations had already moved on (a wallpaper layer at full opacity under the ink
  its callback was about to change), a picture no screen ever shows.
- A text-shadow is part of what is behind the glyphs, so the background shot keeps it (only
  the fill goes transparent). Windows' white desktop labels carry their dark halo; it was
  dropped from the background before, which judged the label against the bare wallpaper.
- Pixels a floating surface covers (position fixed or sticky: the nav, the sticky filter
  bar on /widgets, back to top; and the dock's floating panels, `.td-toast` and `.td-pop`,
  which are positioned inside the dock) are left out of the glyphs and the background of text that
  runs partly under it (`masks` in probe.js, applied in analyze.js). A line half under the
  nav was judged against the nav's protection fill and the blurred copy of itself the
  nav's backdrop filter shows; the footer's small print beside back to top against the
  button. The surface's own drop shadow is part of it (a line just below the nav sat in its
  shadow). Text inside the surface is never masked by it, and a surface counts only where
  hit testing puts it above the text (a fixed one also over its shadow band). Text wholly
  under one is `occluded` as before.
- Any CSS colour is read: `oklch()`, `lab()`, a `color-mix()` kept in its own space are
  drawn into a canvas pixel for their sRGB value (they were dropped, so a progress ring was
  judged by its 20% track alone), and a gradient paint (`url(#...)`) makes an svg icon
  multi-colour (judged by its pixels).

Sideways scroll (390 only): `document.documentElement.scrollWidth > clientWidth` at any
scroll step fails, naming the element that reaches furthest past the right edge (outside
any scroller that ends in the viewport).

### Run it

```sh
npx next build && npx next start -p 3416 &
# everything (hours on one machine)
node scripts/contrast/run.mjs --base=http://localhost:3416
# one shard of CI's split, or one slice
node scripts/contrast/run.mjs --base=http://localhost:3416 --shard=3/40
node scripts/contrast/run.mjs --base=http://localhost:3416 --route=/widgets --size=390x844 --theme=dark --launched
node scripts/contrast/run.mjs --base=http://localhost:3416 --route=/ --kind=scenes --size=1440x900
# --serve[=port] starts and stops `next start` itself; --list prints the jobs;
# --quick samples less (100 ms steps, shorter first paint); --no-fail always exits 0;
# --verbose prints every frame; --eval=<js> logs an expression per frame;
# --frames saves each failing frame whole (frames/); --out=dir (default .next/contrast-report)
node scripts/contrast/summary.mjs dir1 dir2 --out=merged   # merge reports
```

Output: `report.json` (every failing measurement: element, text, page, size, theme,
launch state, state, frame, page time, ratio, required, ink and background hex, box),
`summary.md` (by route, by state, the worst 50 elements, overflow, job notes) and
`crops/*.png` (each failing element at 2x, once per element and state).

### CI

`build` runs `npx next build` once and passes `.next` to 40 `contrast` shards (jobs packed
by weight, `shardOf` in run.mjs). Each shard installs Chromium, starts `next start` and
runs its jobs; `contrast-report` merges them into the run summary and the
`contrast-report` artifact and fails when anything failed. To change the shard count,
edit both `SHARDS` and the matrix list in the workflow. The matrix runs 10 shards at a time
(`strategy.max-parallel: 10`): the account's concurrent-job limit is shared with the app's CI,
so the contrast check never holds more than 10 runners. Shards are packed by job weight, the
minutes measured on CI (run.mjs `allJobs`). Each site workflow keeps one run per branch
(`concurrency`, cancel-in-progress): a new push cancels the run it replaces.

## 2. Tone lint (`scripts/lint/tone-lint.mjs`)

ESLint rules in `scripts/lint/eslint-plugin-kd-tone.mjs` (wired in `eslint.config.mjs`)
and a CSS check in `scripts/lint/tone-css.mjs`. Config (token files, ignored artwork
files, ink helper names, ink custom property names) is at the top of the plugin.

- `kd-tone/no-raw-ink`: literal colours as text or icon ink: Tailwind `text-[#...]`,
  `text-[rgb(...)]`, `text-white`, `text-zinc-500/70`, `fill-`, `stroke-`, `placeholder-`,
  `caret-`, `decoration-`; style objects (`color: "#..."`); SVG `fill="#..."`; DOM writes.
- `kd-tone/no-js-ink`: ink chosen in JS: `color: someVariable` in a style, ink custom
  properties (`--ink`, `--text`, `--accent-ink`, ...) set from JS, `inkTokens()` and
  `inkFor()` called or imported outside the token module, light/dark conditionals that
  return a literal colour.
- CSS: `color`, `fill`, `stroke`, `-webkit-text-fill-color`, `caret-color`,
  `text-decoration-color` with a literal colour, and ink custom properties defined with
  one, outside `src/styles/tone.css`.

```sh
node scripts/lint/tone-lint.mjs --report   # counts by file and rule, exit 0
node scripts/lint/tone-lint.mjs            # every problem, exit 1 on any
```

Making it blocking: CI runs `--report` until the tone rebuild lands. Set the repository
variable `TONE_LINT_BLOCKING` to `1` (Settings, Secrets and variables, Actions,
Variables) and the job runs without `--report`, failing on any problem. To also enforce
it in every local `npm run lint`, change `TONE_LINT`'s default in `eslint.config.mjs`
from `"off"` to `"error"`.

The 0.2 rule (owner, decisions.md): an element whose every failing measurement in a job is
under 0.2 below its ratio, all in one frame, and that frame mid-animation (a state with
"@<time>" or "@<share>%") is reported, not failed: `report.reported`, a "REPORTED" log line and
a "Reported, not failed" table in the summary. A second frame, a settled frame or a bigger miss
still fails. The Try it tour job waits up to 30 s of page time for the lazily mounted desk and
errors if it never appears, so it cannot pass by measuring nothing.

Round 33 (owner): the reported items never go quiet. CI's contrast-report job runs
`reported.mjs` on the merged report: it lists every "reported, not failed" element (worst
frame, ratio, element, and where it showed) in the run's summary and in one PR comment that
each run updates (it starts with `<!-- contrast-reported -->`), and keeps the list as the
`contrast-reported` artifact. It downloads the two earlier runs on the branch that left a list
(a cancelled run is skipped, not counted as clean); an element (same page, element and text,
any size, theme or frame) reported in 3 runs in a row fails the check.

Round 35: text clipped away on the element itself (Tailwind's `sr-only`: `clip-path: inset(50%)`; the legacy `clip: rect(...)` too, on it or an ancestor) is not measured. It paints nothing; with the Kitset swap, the dock weather chip's sr-only "New York" sat over a glyph the second shot hides, so its 1 px box changed between the shots and it read as text at 3.63:1.
