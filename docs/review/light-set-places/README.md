# The light set and the five places on the hero: KD-294's survey

25 December. Each of the 12 new painted pictures was saved as the visitor's Desktop pick, then the
home page was opened at 390x844, 1440x900 and 1920x1080 (light system), before launch and after
(`?checkout=1`). The contrast checker (scripts/contrast, its first-paint frames: every 100 ms from
the first paint, about 3 s, WebGL on) measured every text (4.5:1) and every mark (3:1, the timer's
ring since KD-295) on the hero in every frame. The run is #45's: a first visit writes the pick's
first-paint record, and the measured visit is the next one. That visit's record has no ink yet, so
it opens on the boot guard, the hardest first frame a returning visitor can get.

Failing measurements per picture and size, both runs together (0 is everything at its ratio in
every frame):

| Picture | 390 | 1440 | 1920 |
|---|---|---|---|
| focus/raked-light, Raked light | 0 | 0 | 0 |
| game/light-turn, Light turn | 0 | 0 | 0 |
| stream/crosscurrent, Crosscurrent | 0 | 0 | 4 |
| chill/apricot-sheets, Apricot sheets | 0 | 0 | 0 |
| night/long-trails, Long trails | 0 | 0 | 0 |
| code/weave, Weave | 0 | 0 | 0 |
| create/open-fan, Open fan | 0 | 0 | 0 |
| cities/07, Lamplight | 0 | 0 | 0 |
| cities/08, Stairs to the sea | 0 | 0 | 0 |
| nature/07, Shallow water | 0 | 0 | 0 |
| nature/08, Clearing | 0 | 0 | 0 |
| minimal/07, Morning table | 0 | 0 | 0 |

Before the fixes below, Light turn had 194 at 1440 and 1920, Weave 148, Lamplight 114, Stairs to
the sea 76 at 1920, Shallow water 73 at 1440, Clearing 72 and 57, and an old pick, Nebula
(space/01), 40 at 1440. They are all 0 now.

## What it took

1. **Marks on a Dark card take the Scene's accent/hi** (tone.css, the orchestrator's ruling on
   KD-295, as the app's tokens.css has it). The accent itself was as faint as 1.58:1 over a dark
   pick: Desktop's #2D62C9 on Nebula, 2.63:1 on Light turn. The Scene's number keys, the primary
   buttons and the apps' dots keep their accent.
2. **The hero's Download free and Buy row reads its own patch** (heroLegibility TARGETS,
   `.hi-refund`). Its captions sit straight on the picture, below the text block's glow. On a
   painted picture this bare text uses the patch's ends, not its 5%, and a ceiling of 0.148 for
   #F4F1EA at 4.7:1. Over a mixed patch it gets the text block's band in the tone base, fading out
   above and below. Over Light turn's ember the refund line read 4.43:1 at 1440, in every frame.
   The Scene wallpapers keep their own rule (measured in CI).
3. **A whiter glass under the cards over three light places** (the orchestrator's choice (a)):
   Shallow water, Stairs to the sea and Clearing. Desktop's markLight #2A5BBA (the app's
   marksOnLight) read 2.64 to 2.97:1 on a Light card over their mid tones; the text passed. Over
   these three pictures only, a card with marks (.kit-w) whose patch is darker than 0.46 (3.1:1
   for the mark) gets the Light guard, as strong as the mark needs and at least 62%. In practice
   62% at every size. The mark keeps its colour.
4. **INK_VERSION "shown-2"**: the new target moved the record's item keys, so records of the old
   version aren't used.

## What the shade doesn't reach

- **Crosscurrent at 1920, the timer's "of 25 min"**: 4.45:1 (#E2DED6 on #586944), in the first two
  frames (about 200 ms) of a visit that opens on the boot guard, before and after launch. It
  passes from the third frame on, and on any visit whose record has its ink.

## How to run it

The survey used a local copy of scripts/contrast/run.mjs that saves the pick before each load
(`SEED_PICK=nature/08`) and opens the page twice. It isn't in the repo. The CI contrast run checks
the Scene wallpapers, not saved picks.
