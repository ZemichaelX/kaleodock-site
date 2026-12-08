# Contrast check, round 15 (hero legibility)

**Result: 63 configurations, 5513 text runs and 1500 icons measured, 0 below the bar** (text 4.5:1, icons 3:1).
Lowest text: **4.58:1** (chill / Solid, Solid Kaleo Dock desktop). Lowest icon: **3.52:1** (create / Clear).

Script: `docs/review/round-15/scripts/contrast.js`. Raw results: `docs/review/round-15/perf/contrast.json`. Screenshots: `docs/review/round-15/legibility/`.

## What it checks
- The hero's first screen at 1440x900 (nav, Island, glass switch, headline and subhead, launch card, chips, desk widgets, Scene keys, the Scene hint, the dock), with CSS glass (`?nogl=1`) and reduced motion so every run is the same.
- Every Scene (Alt + 0 to 7) in each glass option (Clear, Prism, Frost, Solid): 32 runs.
- The six hard wallpapers from Figma 454:25591 (Glass petals light, Silk, Night ribbons, Copper flow, Game ribbons, Pebble), picked on Desktop, in each glass option: 24 runs.
- The wallpaper picker open over those six and over Blue window (the bright Windows classics wallpaper the owner flagged): 7 runs.

## How
1. Every visible text run (a line box of a text node) and every glyph (SVG, 8 to 32 px) on screen is recorded with its colour (with opacity), skipping what something else covers at its centre (for example, text under the open picker).
2. The same screen is drawn again with all text and glyphs hidden, so the pixels behind each one are the real background (glass, tint, scrim, wallpaper).
3. For every pixel in the box, the colour is composited over that pixel and the contrast computed; the box's value is the 10th percentile, so a few stray pixels don't count but a busy patch does.
4. A glyph with its own fill (an app tile's glyph) is measured in that fill. Colours that `color-mix()` computes (`color(srgb ...)`) are read in 0..1.
5. One exclusion: text only partly inside a scrolling row (the picker's category chips, under the row's fade edge) is the row's "more" cue; it is measured once scrolled in.

## Fixes this check drove
- Hero legibility (Figma 454:25591): every hero element takes its ink from the wallpaper behind its own box (`src/lib/heroLegibility.ts`), not from the Scene. Darkest 5% at 0.215 or above: dark ink; brightest 5% at 0.183 or below: light ink; otherwise mixed and protected: a soft ellipse scrim behind the headline (860 by 400 at 1440, 62% of the tone base), one more fill on mixed glass (Light 62% or Dark 55% over the glass's own, so 66% or 64% in all; the WebGL panes take the same per pane). Measured again on every wallpaper change, resize and panel open. The seven gradient Scenes are read from a 32 x 18 map taken from the page (`scripts/wallpaper-luma-fine.mjs`); Desktop's painting and every picked wallpaper are read from the image.
- The nav follows the wallpaper behind it over the hero (it was the Scene's ink: invisible on a dark pick on Desktop).
- The wallpaper picker and Control Center panels are measured when they open (the picker was dark on dark over Blue window).
- Solid keeps the headline on the wallpaper's tone (it was light ink on bright wallpapers).
- Clock "Alarm 07:00" chip: the chip takes the widget's tone (it was light text on a light chip).
- Dock Calendar tile weekday: ink/secondary (it was the accent, 3.6:1).
- The Island's leading glyph and the Scene keys' "Alt + key" follow the measured ink; the picker's names and captions use the full secondary ink (64% fell to 3.7:1).
- Pinwall's app tile: a deeper orange, so its off-white glyph holds 3:1.

## Limits
- CSS glass only. The WebGL panes use the same tint amounts and tones per pane, but this machine renders WebGL in software, so it isn't measured here.
- 1440x900 only, first screen only (the owner's brief for this check).
- Ink and tint switch at once when the wallpaper changes; the 200 ms cross-fade in the Figma rule would animate colour, which the motion rules don't allow.

## Every configuration
| Configuration | Texts | Lowest text | Icons | Lowest icon | Below |
|---|---|---|---|---|---|
| Glass petals light (Desktop) / Clear / picker open | 95 | 5.03 (Clear Kaleo Dock desktop) | 26 | 4.84 | 0 |
| Silk (Desktop) / Clear / picker open | 87 | 5.03 (Clear Kaleo Dock desktop) | 26 | 4.84 | 0 |
| Night ribbons (Desktop) / Clear / picker open | 87 | 5.03 (Notify me Kaleo Dock desktop) | 25 | 4.84 | 0 |
| Copper flow (Desktop) / Clear / picker open | 87 | 5.02 (Mara Ilse Kaleo Dock Island, back to top) | 26 | 4.84 | 0 |
| Game ribbons (Desktop) / Clear / picker open | 87 | 5.01 (Saturday 5 December Clock) | 25 | 4.84 | 0 |
| Pebble (Desktop) / Clear / picker open | 87 | 5.03 (Clear Kaleo Dock desktop) | 26 | 4.84 | 0 |
| Blue window (Desktop) / Clear / picker open | 95 | 5.03 (Notify me Kaleo Dock desktop) | 26 | 4.84 | 0 |
| desktop / Clear | 88 | 5.03 (Clear Kaleo Dock desktop) | 24 | 4.84 | 0 |
| focus / Clear | 85 | 4.59 (Clear Kaleo Dock desktop) | 23 | 4.59 | 0 |
| game / Clear | 90 | 5.91 (Clear Kaleo Dock desktop) | 22 | 3.81 | 0 |
| stream / Clear | 88 | 5.05 (Windows finally Kaleo Dock desktop) | 23 | 4.84 | 0 |
| chill / Clear | 85 | 4.64 (Scenes for Windows 10 and 11. Pick a moo) | 22 | 4.43 | 0 |
| night / Clear | 85 | 6.98 (FAQ Site) | 23 | 4.84 | 0 |
| code / Clear | 88 | 5.56 (Clear Kaleo Dock desktop) | 25 | 4.84 | 0 |
| create / Clear | 85 | 5.4 (Clear Kaleo Dock desktop) | 24 | 3.52 | 0 |
| Glass petals light (Desktop) / Clear | 88 | 5.03 (Clear Kaleo Dock desktop) | 24 | 4.84 | 0 |
| Silk (Desktop) / Clear | 88 | 5.03 (Clear Kaleo Dock desktop) | 24 | 4.84 | 0 |
| Night ribbons (Desktop) / Clear | 88 | 5.03 (Notify me Kaleo Dock desktop) | 24 | 4.84 | 0 |
| Copper flow (Desktop) / Clear | 88 | 5.02 (Mara Ilse Kaleo Dock Island, back to top) | 24 | 4.84 | 0 |
| Game ribbons (Desktop) / Clear | 88 | 5.01 (Saturday 5 December Clock) | 24 | 4.84 | 0 |
| Pebble (Desktop) / Clear | 88 | 5.03 (Clear Kaleo Dock desktop) | 24 | 4.84 | 0 |
| desktop / Prism | 88 | 5.03 (Prism Kaleo Dock desktop) | 24 | 4.84 | 0 |
| focus / Prism | 85 | 4.59 (Prism Kaleo Dock desktop) | 23 | 4.59 | 0 |
| game / Prism | 90 | 5.91 (Prism Kaleo Dock desktop) | 22 | 3.81 | 0 |
| stream / Prism | 88 | 5.05 (Windows finally Kaleo Dock desktop) | 23 | 4.84 | 0 |
| chill / Prism | 85 | 4.64 (Scenes for Windows 10 and 11. Pick a moo) | 22 | 4.43 | 0 |
| night / Prism | 85 | 6.98 (FAQ Site) | 23 | 4.84 | 0 |
| code / Prism | 88 | 5.56 (Prism Kaleo Dock desktop) | 25 | 4.84 | 0 |
| create / Prism | 85 | 5.4 (Prism Kaleo Dock desktop) | 24 | 3.52 | 0 |
| Glass petals light (Desktop) / Prism | 88 | 5.03 (Prism Kaleo Dock desktop) | 24 | 4.84 | 0 |
| Silk (Desktop) / Prism | 88 | 5.03 (Prism Kaleo Dock desktop) | 24 | 4.84 | 0 |
| Night ribbons (Desktop) / Prism | 88 | 5.03 (Notify me Kaleo Dock desktop) | 24 | 4.84 | 0 |
| Copper flow (Desktop) / Prism | 88 | 5.02 (Mara Ilse Kaleo Dock Island, back to top) | 24 | 4.84 | 0 |
| Game ribbons (Desktop) / Prism | 88 | 5.01 (Saturday 5 December Clock) | 24 | 4.84 | 0 |
| Pebble (Desktop) / Prism | 88 | 5.03 (Prism Kaleo Dock desktop) | 24 | 4.84 | 0 |
| desktop / Frost | 88 | 5.03 (Frost Kaleo Dock desktop) | 24 | 4.84 | 0 |
| focus / Frost | 85 | 4.59 (Frost Kaleo Dock desktop) | 23 | 4.59 | 0 |
| game / Frost | 90 | 5.91 (Frost Kaleo Dock desktop) | 22 | 4.84 | 0 |
| stream / Frost | 88 | 5.05 (Windows finally Kaleo Dock desktop) | 23 | 4.84 | 0 |
| chill / Frost | 85 | 4.64 (Scenes for Windows 10 and 11. Pick a moo) | 22 | 4.77 | 0 |
| night / Frost | 85 | 7.92 (Sat Dock) | 23 | 4.84 | 0 |
| code / Frost | 88 | 5.56 (Frost Kaleo Dock desktop) | 25 | 4.84 | 0 |
| create / Frost | 85 | 5.4 (Frost Kaleo Dock desktop) | 24 | 3.52 | 0 |
| Glass petals light (Desktop) / Frost | 88 | 5.03 (Frost Kaleo Dock desktop) | 24 | 4.84 | 0 |
| Silk (Desktop) / Frost | 88 | 5.03 (Frost Kaleo Dock desktop) | 24 | 4.84 | 0 |
| Night ribbons (Desktop) / Frost | 88 | 5.03 (Notify me Kaleo Dock desktop) | 24 | 4.84 | 0 |
| Copper flow (Desktop) / Frost | 88 | 5.02 (Mara Ilse Kaleo Dock Island, back to top) | 24 | 4.84 | 0 |
| Game ribbons (Desktop) / Frost | 88 | 5.03 (Notify me Kaleo Dock desktop) | 24 | 4.84 | 0 |
| Pebble (Desktop) / Frost | 88 | 5.03 (Frost Kaleo Dock desktop) | 24 | 4.84 | 0 |
| desktop / Solid | 88 | 5.03 (Notify me Kaleo Dock desktop) | 24 | 4.84 | 0 |
| focus / Solid | 85 | 4.59 (Solid Kaleo Dock desktop) | 23 | 4.59 | 0 |
| game / Solid | 90 | 5.91 (Solid Kaleo Dock desktop) | 22 | 4.84 | 0 |
| stream / Solid | 88 | 5.05 (Windows finally Kaleo Dock desktop) | 23 | 4.84 | 0 |
| chill / Solid | 85 | 4.58 (Solid Kaleo Dock desktop) | 22 | 4.77 | 0 |
| night / Solid | 85 | 8.1 (Sat Dock) | 23 | 4.84 | 0 |
| code / Solid | 88 | 5.56 (Solid Kaleo Dock desktop) | 25 | 4.84 | 0 |
| create / Solid | 85 | 5.28 (Solid Kaleo Dock desktop) | 24 | 3.52 | 0 |
| Glass petals light (Desktop) / Solid | 88 | 5.03 (Notify me Kaleo Dock desktop) | 24 | 4.84 | 0 |
| Silk (Desktop) / Solid | 88 | 5.03 (Notify me Kaleo Dock desktop) | 24 | 4.84 | 0 |
| Night ribbons (Desktop) / Solid | 88 | 5.03 (Notify me Kaleo Dock desktop) | 24 | 4.84 | 0 |
| Copper flow (Desktop) / Solid | 88 | 5.03 (Notify me Kaleo Dock desktop) | 24 | 4.84 | 0 |
| Game ribbons (Desktop) / Solid | 88 | 5.03 (Notify me Kaleo Dock desktop) | 24 | 4.84 | 0 |
| Pebble (Desktop) / Solid | 88 | 5.03 (Notify me Kaleo Dock desktop) | 24 | 4.84 | 0 |
