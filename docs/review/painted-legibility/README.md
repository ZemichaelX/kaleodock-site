# Painted wallpapers on the hero: every text at 4.5:1

Follow-up to #44, 24 December. Every painted pick in the wallpaper picker, saved as the visitor's
choice, then the home page opened at 390x844, 1440x900 and 1920x1080 (light system). The contrast
checker (scripts/contrast, its first-paint frames: every 100 ms from the first paint, about 3 s,
WebGL on) measured every text on the hero in every frame. The seven flat waves (each Scene's 05)
are left out: the owner is replacing them.

Failing measurements per pick and size (0 is every text at 4.5:1 in every frame). Copper flow
(abstract/04) had 233 at 1440 before this work.

| Pick | 390 | 1440 | 1920 |
|---|---|---|---|
| abstract/01 | 0 | 0 | 0 |
| abstract/02 | 0 | 0 | 0 |
| abstract/03 | 0 | 0 | 0 |
| abstract/04 | 0 | 0 | 0 |
| abstract/05 | 0 | 0 | 0 |
| abstract/06 | 0 | 0 | 0 |
| cities/01 | 0 | 0 | 0 |
| cities/03 | 0 | 0 | 0 |
| cities/04 | 0 | 0 | 0 |
| cities/05 | 0 | 0 | 0 |
| glass/01 | 0 | 0 | 0 |
| glass/02 | 0 | 0 | 0 |
| glass/03 | 0 | 0 | 0 |
| glass/04 | 0 | 0 | 0 |
| glass/05 | 0 | 0 | 0 |
| glass/06 | 0 | 0 | 0 |
| minimal/01 | 0 | 0 | 0 |
| minimal/02 | 0 | 0 | 0 |
| minimal/03 | 0 | 0 | 0 |
| minimal/04 | 0 | 0 | 0 |
| minimal/05 | 0 | 0 | 0 |
| minimal/06 | 0 | 0 | 0 |
| nature/01 | 0 | 0 | 0 |
| nature/02 | 0 | 0 | 0 |
| nature/03 | 0 | 0 | 0 |
| nature/04 | 0 | 0 | 0 |
| nature/05 | 0 | 0 | 0 |
| nature/06 | 0 | 0 | 0 |
| space/01 | 0 | 0 | 0 |
| space/02 | 0 | 0 | 0 |
| space/03 | 0 | 0 | 0 |
| space/04 | 0 | 0 | 0 |
| space/05 | 0 | 0 | 0 |
| space/06 | 0 | 0 | 0 |

What it took (src/lib/heroLegibility.ts unless named):

1. **The guard follows the picture.** A mixed patch's guard (the glass fill under the text) was
   always 62% (Light) or 55% (Dark). Now it is what the patch's brightest (or darkest) 2% needs for
   5.2:1, up to 85% (`guardFor`), written as `--leg-guard` and read by the CSS glass, the headline's
   glow and the WebGL panes (engine.ts).
2. **The whole file, not its thumbnail.** The legibility grid of a painted picture is read from the
   full file, with each cell's brightest and darkest samples, so thin bright lines count.
3. **Painted floors.** "Dark ink is fine on clear glass" needed the patch's darkest 5% at 0.215; on a
   painted picture it is 0.27 (and light ink's ceiling 0.17), what the secondary inks need on clear glass.
4. **WebGL hand-over.** The page's CSS glass stays until the canvas has faded in (300 ms), not the
   frame it starts to: every pane read 1.7:1 for one frame at 1.4 s (engine.ts).
5. **The Island keeps its CSS guard over a mixed patch** on top of the canvas's (globals.css): on a
   phone the canvas's pane under it read far below its 62%.
6. **The headline's glow stops short of the Island on a phone** (a band, fading in over the 20 px above
   the text, instead of the ellipse that reached 85 px up): the Island and the card read their own
   patch of picture while they sat on the glow.
7. **The first-paint record counts shown elements only** (heroBoot.ts, heroLegibility.ts `inkOf`):
   the server's page holds the laptop desk's widgets too, hidden on a phone, so the record's ink went to
   a hidden widget until hydration. The head script also keeps watching until hydration, which replaces
   the phone's widget node. The ink has its own version (`INK_VERSION`, lib/bootPick.ts): a record saved
   before keeps its wallpaper from the first frame and only its ink is dropped.
8. **A painted pick with no ink yet opens guarded** (html[data-boot-guard]: every hero surface and the
   nav on their guard, CSS and WebGL) until the picture is measured, then the measured ink takes over in
   the same frame. Film cases `painted-noink` and `painted-oldink` (390, 1440, 1920, both lines); with
   the ink stripped, Copper flow, Nature 04 and Space 04 read 0 failing measurements in every first frame.

How it ran: `scripts/contrast/run.mjs --route=/ --kind=page --prelaunch --size=WxH --theme=light`,
with a local addition that is not in the repo: it seeded localStorage with the pick and its first-paint
record (from two earlier visits) and stopped after the first-paint frames. CI's contrast run covers the
Scene wallpapers, not each painted pick.
