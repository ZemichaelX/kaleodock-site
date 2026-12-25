# The light set on the hero: survey and shade (KD-294)

25 December. The seven Scenes' new wallpapers (claude/light-set-crops 3be76aa6) through the same
survey and shade as the painted wallpapers (docs/review/painted-legibility): every text on the hero
against 4.5:1 (3:1 for large text), in every frame of every Scene switch.

How it ran: `scripts/contrast/run.mjs --route=/ --kind=scenes --size=WxH --theme=light|dark`, the CI
contrast check's Scenes job (every Scene key in turn, sampled through each crossfade and settled,
WebGL on; at 1440 also without WebGL and with reduced motion), before and after launch.

## Failing measurements

Before the shade (the light set on main's legibility, 1440 and 390, light system):

| Size | Before launch | After launch |
|---|---|---|
| 390x844 | 27 | 91 |
| 1440x900 | 55 | 68 |

The worst: Night's amber trails under the date widget at 1440 (2.24:1 at rest), Game's ember under
the widgets at 390, Stream's and Code's green and violet under the trial line at 390 (4.38:1 at rest).

After (this branch, 948adcb):

| Size | Light, before launch | Light, after launch | Dark, before launch | Dark, after launch |
|---|---|---|---|---|
| 390x844 | 0 | 0 | 0 | 0 |
| 1366x768 | 0 | 0 | 0 | 0 |
| 1440x900 | 1 | 0 | 1 | 1 |
| 1536x816 | 3 | 3 | 3 | 3 |
| 1920x1080 | 0 | 0 | 0 | 0 |

At 1440 without WebGL: 0 (light), 1 (dark, the same frame as below). With reduced motion: 0.

## What it took

1. **The painted shade for the light set.** Its legibility grids (scripts/wallpaper-luma-fine.mjs,
   src/lib/wallLumaFine.ts) carry each cell's brightest and darkest sample, as a painted picture
   read in the page does. So `classify` gives the seven Scenes the painted floors (dark ink needs the
   patch's darkest 5% at 0.27, light ink its brightest 5% at 0.17) and a guard that follows the
   picture (5.2:1 from the patch's brightest or darkest 2%, up to 85%). The other owner's wallpapers
   keep their grids. The grids file grows by 61 KB gzipped; it loads at idle, never on a switch.
2. **The hero's Download free and Buy row reads its own patch** (after launch). Its captions sat
   below the text block's glow on the hero's ink. It is a legibility target now, with the text
   block's glow over a mixed patch. INK_VERSION is shown-2: a saved record's item indices moved.

## What the shade can't reach: for the wallpaper chat

Both are one frame, as a switch leaves Stream (to Chill), at the moment the new picture is half
painted: the old light ink still on Stream's lime, the guard already the next picture's. At rest,
and in every other switch, they read.

| Scene | Width | Place | What is under it | Frame |
|---|---|---|---|---|
| Stream | 1440 | Dock clock, bottom right (x 1411 to 1433, y 837 to 861 of 1440x900) | The bright lime ring at the bottom right | 3.68:1, 50 ms into Stream to Chill, light and dark, with and without WebGL |
| Stream | 1536 | The desk's Focus timer, right column (x 1322 to 1393, y 352 to 440 of 1536x816) | The lime rings where they meet on the right | 1.05 to 1.40:1, the first frame of Stream to Chill, light and dark |

Moving those lime lines out of the dock's clock corner at 1440 and off the right widget column at
1536 would take both away. A stronger guard for those frames would need the dark glass over the
lime for the whole switch, which would make Stream dull every time it is left.
