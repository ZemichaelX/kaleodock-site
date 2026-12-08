# Contrast check, round 16 (the dock and the Scene keys)

**Result after: 251 configurations, 10,454 text runs and 3,675 glyphs measured, 0 below the bar** (text 4.5:1, glyphs 3:1).
Before (round-16 at 0cdce14, the dock the owner reviewed in PR #18): 248 configurations, 10,650 text runs, 3,579 glyphs, **9 below**.

Lowest after: text **4.58:1** (chill / Solid, the glass switch's "Solid", as in round 15); in the dock and the Scene keys, text **4.59:1** (the "1" key, focus / Clear) and glyphs **3.47:1** (game / Clear, unchanged). Over the wallpaper sweep the dock and keys never go under **4.97:1** for text or **5.72:1** for glyphs (before: 2.44 and 4.7).

The after build is r16-leg with round-16 merged in (65b461c: the hero desk cards on the WidgetFrame), so the matrix's text count changed with those cards (5,470 to 5,190 runs), not with this work.

Scripts: `docs/review/round-16/scripts/contrast.js` (the checker), `contrast-tables.py` (the tables below), `legibility-shots.js` and `battery-shots.js` (screenshots).
Raw results: `docs/review/round-16/contrast/before.json`, `after.json` (with their `.log`), `webgl-requested-sample.json`.
Screenshots: `docs/review/round-16/legibility/`.

## What it checks (1440x900, CSS glass `?nogl=1`, reduced motion)
1. **The round 15 matrix, full first screen** (63 runs): every Scene (Alt + 0 to 7) in Clear, Prism, Frost and Solid; the six hard wallpapers of Figma 454:25591 picked on Desktop in each glass option; the wallpaper picker open over those six and over Blue window.
2. **The wallpaper sweep, the dock and the Scene keys only**: Desktop's own painting and every wallpaper the site offers (`public/painted/manifest.json`), picked on Desktop, in Clear: 59 runs. Every light or mixed one runs again in Prism, Frost and Solid: a light wallpaper in `wallpaperTones.json`, or one where the dock, a dock part or the keys measured dark ink or mixed. That is 43 wallpapers after (42 before), so 188 sweep runs after, 185 before.
   - **The 61:** Figma's tone map counts 61 (the 60 painted files and Desktop's painting). Two painted files, Cities 02 and Cities 06, are hidden on the site (`HIDDEN` in `src/lib/wallpapers.ts`, below the bar until the owner replaces them), so they can't be picked and aren't measured: 59 of 61.
   - The 16 dark wallpapers that only run in Clear take one light ink and Glass Clear's own fill everywhere; Prism has the same fill (it tints the rim only), Frost a stronger one and Solid is opaque, so Clear is their weakest case.

## How
1. Every visible text run (a line box of a text node) and every glyph (an SVG 8 to 32 px, or a glyph drawn as a CSS mask, measured in its background colour) is recorded with its colour and opacity, skipping what something else covers at its centre. The battery's liquid is a fill, not a glyph.
2. The same screen is drawn again with all text and the recorded glyphs hidden (only those: the liquid and the glass stay), so the pixels behind each one are its real background.
3. For every pixel of the box the colour is composited over it and the contrast computed; the box's value is the 10th percentile (a few stray pixels don't count, a busy patch does).
4. New in round 16: inside each box a 12 x 6 grid of hit tests marks the cells something else covers, and those pixels are skipped. An open panel's edge across a widget's number is not that number's background: with the picker open over Night ribbons, the Weather card's "64" measured 2.25:1 against the picker's glass across a third of its box; its visible part is 8.7:1. Every partly covered item is listed below with its visible share and the contrast of its visible part (the rest are line boxes whose edge cells touch a neighbour, 67% to 92% visible). The before run used the round 15 method (no cell mask); none of its items was cut by a panel (its picker runs all passed).
5. Options: `ONLY=<regex>`, `SET=matrix|sweep`, `GL=1` (WebGL requested; run under xvfb).

## What changed, and what the check found
- **The dock, part by part** (`src/lib/heroLegibility.ts`, `splitDock`): the wide dock's apps, widgets and tray (with Wallpaper, Edit and Show desktop) are read over their own stretch of the wallpaper. When they disagree, each part carries its own ink (`data-leg-ink`, `data-leg-mix` on the part), the dock's derived tokens (accent, wells, lines, the battery lens) are derived again on each part, and the dock's one glass pane takes each part's fill under it, changing over the separators (`data-leg-split`, `--leg-x1`, `--leg-x2`). A mixed part keeps the stronger fill (66% Light, 64% Dark), as in round 15. 19 of the 59 wallpapers split in Clear. Before, a dock over a light-left, dark-right wallpaper (Paper suns, Glass petals) took one light ink and a 64% dark slab across its whole width: off-white over a grey glass on the cream end, with Edit looking disabled.
- **Edit**: was an 8% well; it read as disabled and fell to **2.44:1** on Dusk skyline (the lit windows showed through). Now its own frosted pill in the tone base (Light 62%, Dark 42%) with the rim.
- **The notification count**: the bell's "3" was a fixed off-white on the accent: **3.22:1** on Create's pink, **3.76:1** on Chill's amber. Now the Scene's own text-on-accent colour (dark text in the Light tone, as before).
- **The dock Calendar's weekday**: 11px caps in secondary ink, **4.45:1** on Sage wave. Now primary ink.
- **Battery collapsed to icon-only**: the neutral icon tile, like Wi-Fi and Sound (below).
- **WebGL panes**: a measurement that changes anything now draws one glass frame (`engine.kick`), so a WebGL pane (Island, Scenes hint, hero card) never keeps the previous wallpaper's tint while the engine sleeps (reduced motion, or while the dock holds the drift).
- **The Scene keys** already followed `data-leg-ink` on `.hk-keys` in this build (numbers, "Alt + key", the hint) and pass on every wallpaper and style (lowest 4.59:1). The items the hero desk run flagged outside its cards: the badge is fixed above; the Scenes hint's close glyph and "Alt +" on Game ribbons pass in all 63 matrix runs on the merged build here (nothing under 4.5:1 or 3:1).

## Limits
- **WebGL**: the dock and the Scene keys are CSS glass in both modes (the dock's refraction is a CSS backdrop filter); only the Island, the Scenes hint and the hero card are WebGL panes. A sample of 4 sweep runs with WebGL requested (`GL=1`, xvfb, SwiftShader, headful: Desktop's own, Silk, Paper suns, Dusk skyline; `webgl-requested-sample.json`) passed, but the engine never went live in this machine: SwiftShader takes 1.6 to 1.8 s a frame and the safety net keeps CSS glass (with `glassguard=off` too, no first frame was confirmed). So the shader's own tint is **not** measured; it uses the same per-pane amounts as the CSS (engine.ts).
- Measured at 1440x900 only. 1920x1080 and 390 were checked by eye (Paper suns: the split, the tray, the phone dock).
- The sweep measures the dock and the keys only; the rest of the first screen is the matrix's.
- Text runs and glyphs only: app artwork (images) is not measured.

## Battery tile states
`legibility/battery-states.png`: over a light (Lens) and a dark (Copper flow) wallpaper, collapsed and full (`?tiles=full`), at 82%, 22% (low), 8% (critical) and charging (64%). Collapsed: the Fluent battery glyph for the level in the tile's ink (amber or red when low or critical, the charging glyph when plugged in) on the same neutral tile as Wi-Fi and Sound: no liquid, no accent. Full (when the tray has room): Figma's Dock tile/Battery, Style=Liquid, Layout=Full, unchanged: the liquid in the accent, amber or red by level, the number on the frosted lens, the charging wave, the slosh on drag. The collapse table is unchanged.

## Totals
| Run | Configurations | Texts | Glyphs | of which dock + keys texts | dock + keys glyphs | Below | Lowest text | Lowest glyph | Lowest dock + keys (text / glyph) |
|---|---|---|---|---|---|---|---|---|---|
| Before, round 15 matrix | 63 | 5470 | 1544 | 1744 | 697 | **6** | 3.22 (create / Clear: 3 Notifications, 3 new) | 3.47 (game / Clear: Dock) | 3.22 / 3.47 |
| Before, wallpaper sweep | 185 | 5180 | 2035 | 5180 | 2035 | **3** | 2.44 (sweep: cities/01 Dusk skyline / Clear: Edit Edit the dock) | 4.7 (sweep: space/03 Milky Way / Clear: Edit the dock) | 2.44 / 4.7 |
| After, round 15 matrix | 63 | 5190 | 1607 | 1744 | 697 | **0** | 4.58 (chill / Solid: Solid Kaleo Dock desktop) | 3.47 (game / Clear: Dock) | 4.59 / 3.47 |
| After, wallpaper sweep | 188 | 5264 | 2068 | 5264 | 2068 | **0** | 4.97 (sweep: abstract/05 Ember / Clear: Mara Ilse Pause Low Tide Study) | 5.72 (sweep: minimal/06 Sage wave / Clear: Start) | 4.97 / 5.72 |

### Everything below the bar

| Run | Configuration | Item | Where | Contrast |
|---|---|---|---|---|
| Before | chill / Clear | text "3" | dock, Notifications, 3 new | 3.76 |
| Before | create / Clear | text "3" | dock, Notifications, 3 new | 3.22 |
| Before | chill / Prism | text "3" | dock, Notifications, 3 new | 3.76 |
| Before | create / Prism | text "3" | dock, Notifications, 3 new | 3.22 |
| Before | chill / Frost | text "3" | dock, Notifications, 3 new | 3.76 |
| Before | create / Frost | text "3" | dock, Notifications, 3 new | 3.22 |
| Before | sweep: cities/01 Dusk skyline / Clear | text "Edit" | dock, Edit the dock | 2.44 |
| Before | sweep: minimal/06 Sage wave / Clear | text "Sat" | dock, Dock | 4.45 |
| Before | sweep: minimal/06 Sage wave / Prism | text "Sat" | dock, Dock | 4.45 |
| After | none | | | |

### Partly covered items (after): the value of the visible part

Grouped by item over every configuration it appears in: how often, the smallest visible share, the lowest contrast of the visible part.

| Item | Where | Configurations | Smallest visible share | Lowest contrast |
|---|---|---|---|---|
| text "Sat" | dock, Dock | 251 | 0.92 | 5.29 |
| text "4" | dock, Dock | 247 | 0.92 | 7.01 |
| text "6" | dock, Dock | 243 | 0.92 | 7.09 |
| text "1" | dock, Pause focus timer, 18:20 left | 150 | 0.92 | 6.53 |
| text "8" | dock, Pause focus timer, 18:20 left | 150 | 0.92 | 6.55 |
| text ":" | dock, Pause focus timer, 18:20 left | 150 | 0.83 | 6.55 |
| text "2" | dock, Pause focus timer, 18:20 left | 150 | 0.92 | 6.55 |
| text "1" | dock, Pause focus timer, 18:21 left | 66 | 0.92 | 6.53 |
| text "8" | dock, Pause focus timer, 18:21 left | 66 | 0.92 | 6.55 |
| text ":" | dock, Pause focus timer, 18:21 left | 66 | 0.83 | 6.55 |
| text "2" | dock, Pause focus timer, 18:21 left | 66 | 0.92 | 6.55 |
| text "21:27" | page, Clock | 63 | 0.83 | 7.39 |
| text "64" | page, Weather | 63 | 0.67 | 8.7 |
| text "°" | page, Weather | 63 | 0.67 | 8.07 |
| text "Windows finally" | page, Kaleo Dock desktop | 63 | 0.85 | 5 |
| text "1" | dock, Pause focus timer, 18:18 left | 30 | 0.92 | 6.72 |
| text "1" | dock, Pause focus timer, 18:19 left | 24 | 0.92 | 6.72 |
| text "18:20" | page, Focus timer, 18:20 left of 25 | 21 | 0.88 | 11.65 |
| text "18:18" | page, Focus timer, 18:18 left of 25 | 21 | 0.88 | 7.99 |
| text "8" | dock, Pause focus timer, 18:18 left | 15 | 0.92 | 6.83 |
| text ":" | dock, Pause focus timer, 18:18 left | 15 | 0.83 | 6.98 |
| text "8" | dock, Pause focus timer, 18:19 left | 12 | 0.92 | 6.83 |
| text ":" | dock, Pause focus timer, 18:19 left | 12 | 0.83 | 6.98 |
| text "18:19" | page, Focus timer, 18:19 left of 25 | 9 | 0.88 | 7.99 |
| text "1" | dock, Dock | 8 | 0.92 | 9.64 |
| text "18:21" | page, Focus timer, 18:21 left of 25 | 7 | 0.88 | 11.65 |
| text "GPU temp" | dock, Dock | 4 | 0.75 | 9.51 |
| text "," | dock, Dock | 4 | 0.75 | 16.59 |
| text "2" | dock, Dock | 4 | 0.92 | 16.49 |
| text "9" | dock, Dock | 4 | 0.92 | 16.27 |
| text "Viewers" | dock, Dock | 4 | 0.67 | 11.04 |
| text "1:12:31" | dock, Dock | 3 | 0.88 | 16.61 |
| text "1" | dock, CPU 14% | 3 | 0.92 | 16.36 |
| text "4" | dock, CPU 14% | 3 | 0.92 | 16.36 |
| text "1:12:30" | dock, Dock | 1 | 0.88 | 16.61 |
| text "1" | dock, CPU 17% | 1 | 0.92 | 16.36 |
| text "7" | dock, CPU 17% | 1 | 0.92 | 16.36 |

### The wallpaper sweep, after (dock and Scene keys)

| Wallpaper / style | Dock (whole) | Parts | Keys | Texts | Lowest text | Glyphs | Lowest glyph | Below |
|---|---|---|---|---|---|---|---|---|
| own Desktop own / Clear | light | one ink | light | 28 | 6.83 | 11 | 11.22 | 0 |
| abstract/01 Silk / Clear | dark+mix | apps:light+mix widgets:dark+mix tray:dark+mix | dark+mix | 28 | 5.03 | 11 | 12 | 0 |
| abstract/02 Terracotta flow / Clear | dark+mix | apps:light+mix widgets:dark tray:dark+mix | light+mix | 28 | 5.03 | 11 | 8.46 | 0 |
| abstract/03 Paper suns / Clear | light+mix | apps:dark widgets:dark+mix tray:light | dark | 28 | 5.03 | 11 | 8.79 | 0 |
| abstract/04 Copper flow / Clear | light+mix | apps:light widgets:light+mix tray:light+mix | light | 28 | 6.83 | 11 | 11.2 | 0 |
| abstract/05 Ember / Clear | dark+mix | apps:dark+mix widgets:dark tray:light+mix | dark+mix | 28 | 4.97 | 11 | 6.42 | 0 |
| abstract/06 Contours / Clear | light | one ink | light | 28 | 6.83 | 11 | 10.36 | 0 |
| glass/01 Pebble / Clear | dark+mix | apps:dark widgets:dark tray:dark+mix | dark | 28 | 5.03 | 11 | 9.38 | 0 |
| glass/02 Drops / Clear | light+mix | apps:light widgets:light tray:dark+mix | light | 28 | 5.1 | 11 | 7.91 | 0 |
| glass/03 Lens / Clear | dark | one ink | dark | 28 | 5.03 | 11 | 13.18 | 0 |
| glass/04 Ring / Clear | light+mix | apps:light widgets:light+mix tray:light+mix | light | 28 | 6.83 | 11 | 11.73 | 0 |
| glass/05 Fluted / Clear | light+mix | apps:light widgets:light+mix tray:light+mix | light | 28 | 6.23 | 11 | 10.38 | 0 |
| glass/06 Window light / Clear | dark | one ink | dark | 28 | 5.03 | 11 | 6.39 | 0 |
| nature/01 Alpine dawn / Clear | light | one ink | light | 28 | 6.83 | 11 | 12.04 | 0 |
| nature/02 Dunes / Clear | light | one ink | light | 28 | 5.64 | 11 | 7.25 | 0 |
| nature/03 Pine mist / Clear | dark+mix | one ink | light | 28 | 5.03 | 11 | 11.69 | 0 |
| nature/04 Still lake / Clear | light | one ink | light+mix | 28 | 5.42 | 11 | 7.49 | 0 |
| nature/05 Open sea / Clear | light+mix | apps:light widgets:light+mix tray:light+mix | light | 28 | 6.83 | 11 | 10.3 | 0 |
| nature/06 Aurora / Clear | light | one ink | light | 28 | 6.83 | 11 | 17.42 | 0 |
| cities/01 Dusk skyline / Clear | light | one ink | light | 28 | 6.83 | 11 | 8.68 | 0 |
| cities/03 Fog towers / Clear | dark | one ink | dark | 28 | 5.03 | 11 | 12 | 0 |
| cities/04 Sunrise / Clear | light | one ink | light+mix | 28 | 6.83 | 11 | 7.47 | 0 |
| cities/05 Bridge at dusk / Clear | light+mix | apps:dark+mix widgets:light+mix tray:light | dark+mix | 28 | 5.03 | 11 | 8.61 | 0 |
| space/01 Nebula / Clear | light | one ink | light | 28 | 6.83 | 11 | 10.23 | 0 |
| space/02 Planet rise / Clear | light+mix | apps:light+mix widgets:light tray:light+mix | light+mix | 28 | 6.83 | 11 | 7.23 | 0 |
| space/03 Milky Way / Clear | light | one ink | light | 28 | 6.83 | 11 | 9.66 | 0 |
| space/04 Eclipse / Clear | light | one ink | light | 28 | 6.83 | 11 | 12.23 | 0 |
| space/05 Ringed planet / Clear | light | one ink | light | 28 | 6.83 | 11 | 17.47 | 0 |
| space/06 Deep field / Clear | light | one ink | light | 28 | 6.83 | 11 | 15.34 | 0 |
| minimal/01 Horizon / Clear | dark | one ink | dark | 28 | 5.03 | 11 | 9.82 | 0 |
| minimal/02 Setting sun / Clear | light | one ink | light | 28 | 6.83 | 11 | 13.21 | 0 |
| minimal/03 Morning fog / Clear | dark | one ink | dark | 28 | 5.03 | 11 | 11.87 | 0 |
| minimal/04 Graphite / Clear | light | one ink | light | 28 | 6.83 | 11 | 16.02 | 0 |
| minimal/05 Arcs / Clear | dark+mix | one ink | dark+mix | 28 | 5.03 | 11 | 9.9 | 0 |
| minimal/06 Sage wave / Clear | light | one ink | light+mix | 28 | 5.29 | 11 | 5.72 | 0 |
| classics/01 Glass petals / Clear | light+mix | apps:light+mix widgets:dark+mix tray:light+mix | dark+mix | 28 | 5.03 | 11 | 10.84 | 0 |
| classics/02 Glass petals light / Clear | dark | one ink | dark | 28 | 5.03 | 11 | 9.25 | 0 |
| classics/03 Blue window / Clear | light | one ink | light | 28 | 6.83 | 11 | 10.74 | 0 |
| focus/01 Focus ribbons / Clear | dark | one ink | dark+mix | 28 | 5.03 | 11 | 10.41 | 0 |
| focus/02 Focus glass / Clear | dark+mix | apps:dark widgets:dark+mix tray:dark | dark | 28 | 5.03 | 11 | 6.89 | 0 |
| focus/03 Focus waves / Clear | dark | one ink | dark | 28 | 5.03 | 11 | 8.85 | 0 |
| game/01 Game ribbons / Clear | light | one ink | light | 28 | 6.83 | 11 | 16.59 | 0 |
| game/02 Game glass / Clear | light+mix | apps:light widgets:light+mix tray:light+mix | light | 28 | 6.83 | 11 | 12.75 | 0 |
| game/03 Game waves / Clear | light+mix | apps:light widgets:light+mix tray:light | light+mix | 28 | 6.83 | 11 | 12.35 | 0 |
| stream/01 Stream ribbons / Clear | light+mix | apps:light widgets:light tray:light+mix | light | 28 | 6.83 | 11 | 12.29 | 0 |
| stream/02 Stream glass / Clear | light+mix | apps:light+mix widgets:light+mix tray:light | light+mix | 28 | 6.83 | 11 | 8.43 | 0 |
| stream/03 Stream waves / Clear | dark | one ink | dark | 28 | 5.03 | 11 | 12.01 | 0 |
| chill/01 Chill ribbons / Clear | dark+mix | one ink | dark | 28 | 5.03 | 11 | 10.01 | 0 |
| chill/02 Chill glass / Clear | dark+mix | one ink | dark | 28 | 5.03 | 11 | 10.21 | 0 |
| chill/03 Chill waves / Clear | dark | one ink | dark | 28 | 5.03 | 11 | 10.75 | 0 |
| night/01 Night ribbons / Clear | light | one ink | dark+mix | 28 | 6.83 | 11 | 6.77 | 0 |
| night/02 Night glass / Clear | light | one ink | light+mix | 28 | 6.83 | 11 | 6.38 | 0 |
| night/03 Night waves / Clear | dark | one ink | dark | 28 | 5.03 | 11 | 6.96 | 0 |
| code/01 Code ribbons / Clear | light | apps:light+mix widgets:light tray:light | light | 28 | 6.83 | 11 | 11.79 | 0 |
| code/02 Code glass / Clear | light | one ink | light | 28 | 6.83 | 11 | 16.51 | 0 |
| code/03 Code waves / Clear | light | one ink | light | 28 | 6.66 | 11 | 8.33 | 0 |
| create/01 Create ribbons / Clear | dark | one ink | dark | 28 | 5.03 | 11 | 8.16 | 0 |
| create/02 Create glass / Clear | dark | one ink | dark | 28 | 5.03 | 11 | 10.45 | 0 |
| create/03 Create waves / Clear | dark | one ink | dark | 28 | 5.03 | 11 | 8.29 | 0 |
| own Desktop own / Prism | light | one ink | light | 28 | 6.83 | 11 | 11.22 | 0 |
| abstract/01 Silk / Prism | dark+mix | apps:light+mix widgets:dark+mix tray:dark+mix | dark+mix | 28 | 5.03 | 11 | 12 | 0 |
| abstract/02 Terracotta flow / Prism | dark+mix | apps:light+mix widgets:dark tray:dark+mix | light+mix | 28 | 5.03 | 11 | 8.46 | 0 |
| abstract/03 Paper suns / Prism | light+mix | apps:dark widgets:dark+mix tray:light | dark | 28 | 5.03 | 11 | 8.79 | 0 |
| abstract/04 Copper flow / Prism | light+mix | apps:light widgets:light+mix tray:light+mix | light | 28 | 6.83 | 11 | 11.2 | 0 |
| abstract/05 Ember / Prism | dark+mix | apps:dark+mix widgets:dark tray:light+mix | dark+mix | 28 | 4.97 | 11 | 6.42 | 0 |
| glass/01 Pebble / Prism | dark+mix | apps:dark widgets:dark tray:dark+mix | dark | 28 | 5.03 | 11 | 9.38 | 0 |
| glass/02 Drops / Prism | light+mix | apps:light widgets:light tray:dark+mix | light | 28 | 5.1 | 11 | 7.91 | 0 |
| glass/03 Lens / Prism | dark | one ink | dark | 28 | 5.03 | 11 | 13.18 | 0 |
| glass/04 Ring / Prism | light+mix | apps:light widgets:light+mix tray:light+mix | light | 28 | 6.83 | 11 | 11.73 | 0 |
| glass/05 Fluted / Prism | light+mix | apps:light widgets:light+mix tray:light+mix | light | 28 | 6.23 | 11 | 10.38 | 0 |
| glass/06 Window light / Prism | dark | one ink | dark | 28 | 5.03 | 11 | 6.39 | 0 |
| nature/03 Pine mist / Prism | dark+mix | one ink | light | 28 | 5.03 | 11 | 11.69 | 0 |
| nature/04 Still lake / Prism | light | one ink | light+mix | 28 | 5.42 | 11 | 7.49 | 0 |
| nature/05 Open sea / Prism | light+mix | apps:light widgets:light+mix tray:light+mix | light | 28 | 6.83 | 11 | 10.3 | 0 |
| cities/03 Fog towers / Prism | dark | one ink | dark | 28 | 5.03 | 11 | 12 | 0 |
| cities/04 Sunrise / Prism | light | one ink | light+mix | 28 | 6.83 | 11 | 7.47 | 0 |
| cities/05 Bridge at dusk / Prism | light+mix | apps:dark+mix widgets:light+mix tray:light | dark+mix | 28 | 5.03 | 11 | 8.61 | 0 |
| space/02 Planet rise / Prism | light+mix | apps:light+mix widgets:light tray:light+mix | light+mix | 28 | 6.83 | 11 | 7.23 | 0 |
| minimal/01 Horizon / Prism | dark | one ink | dark | 28 | 5.03 | 11 | 9.82 | 0 |
| minimal/03 Morning fog / Prism | dark | one ink | dark | 28 | 5.03 | 11 | 11.87 | 0 |
| minimal/05 Arcs / Prism | dark+mix | one ink | dark+mix | 28 | 5.03 | 11 | 9.9 | 0 |
| minimal/06 Sage wave / Prism | light | one ink | light+mix | 28 | 5.29 | 11 | 5.72 | 0 |
| classics/01 Glass petals / Prism | light+mix | apps:light+mix widgets:dark+mix tray:light+mix | dark+mix | 28 | 5.03 | 11 | 10.84 | 0 |
| classics/02 Glass petals light / Prism | dark | one ink | dark | 28 | 5.03 | 11 | 9.25 | 0 |
| focus/01 Focus ribbons / Prism | dark | one ink | dark+mix | 28 | 5.03 | 11 | 10.41 | 0 |
| focus/02 Focus glass / Prism | dark+mix | apps:dark widgets:dark+mix tray:dark | dark | 28 | 5.03 | 11 | 6.89 | 0 |
| focus/03 Focus waves / Prism | dark | one ink | dark | 28 | 5.03 | 11 | 8.85 | 0 |
| game/02 Game glass / Prism | light+mix | apps:light widgets:light+mix tray:light+mix | light | 28 | 6.83 | 11 | 12.75 | 0 |
| game/03 Game waves / Prism | light+mix | apps:light widgets:light+mix tray:light | light+mix | 28 | 6.83 | 11 | 12.35 | 0 |
| stream/01 Stream ribbons / Prism | light+mix | apps:light widgets:light tray:light+mix | light | 28 | 6.83 | 11 | 12.29 | 0 |
| stream/02 Stream glass / Prism | light+mix | apps:light+mix widgets:light+mix tray:light | light+mix | 28 | 6.83 | 11 | 8.43 | 0 |
| stream/03 Stream waves / Prism | dark | one ink | dark | 28 | 5.03 | 11 | 12.01 | 0 |
| chill/01 Chill ribbons / Prism | dark+mix | one ink | dark | 28 | 5.03 | 11 | 10.01 | 0 |
| chill/02 Chill glass / Prism | dark+mix | one ink | dark | 28 | 5.03 | 11 | 10.21 | 0 |
| chill/03 Chill waves / Prism | dark | one ink | dark | 28 | 5.03 | 11 | 10.75 | 0 |
| night/01 Night ribbons / Prism | light | one ink | dark+mix | 28 | 6.83 | 11 | 6.77 | 0 |
| night/02 Night glass / Prism | light | one ink | light+mix | 28 | 6.83 | 11 | 6.38 | 0 |
| night/03 Night waves / Prism | dark | one ink | dark | 28 | 5.03 | 11 | 6.96 | 0 |
| code/01 Code ribbons / Prism | light | apps:light+mix widgets:light tray:light | light | 28 | 6.83 | 11 | 11.79 | 0 |
| create/01 Create ribbons / Prism | dark | one ink | dark | 28 | 5.03 | 11 | 8.16 | 0 |
| create/02 Create glass / Prism | dark | one ink | dark | 28 | 5.03 | 11 | 10.45 | 0 |
| create/03 Create waves / Prism | dark | one ink | dark | 28 | 5.03 | 11 | 8.29 | 0 |
| own Desktop own / Frost | light | one ink | light | 28 | 6.83 | 11 | 13.31 | 0 |
| abstract/01 Silk / Frost | dark+mix | apps:light+mix widgets:dark+mix tray:dark+mix | dark+mix | 28 | 5.03 | 11 | 13.69 | 0 |
| abstract/02 Terracotta flow / Frost | dark+mix | apps:light+mix widgets:dark tray:dark+mix | light+mix | 28 | 5.03 | 11 | 13.01 | 0 |
| abstract/03 Paper suns / Frost | light+mix | apps:dark widgets:dark+mix tray:light | dark | 28 | 5.03 | 11 | 12.7 | 0 |
| abstract/04 Copper flow / Frost | light+mix | apps:light widgets:light+mix tray:light+mix | light | 28 | 6.83 | 11 | 13.87 | 0 |
| abstract/05 Ember / Frost | dark+mix | apps:dark+mix widgets:dark tray:light+mix | dark+mix | 28 | 5.03 | 11 | 10.11 | 0 |
| glass/01 Pebble / Frost | dark+mix | apps:dark widgets:dark tray:dark+mix | dark | 28 | 5.03 | 11 | 13.41 | 0 |
| glass/02 Drops / Frost | light+mix | apps:light widgets:light tray:dark+mix | light | 28 | 5.1 | 11 | 13.13 | 0 |
| glass/03 Lens / Frost | dark | one ink | dark | 28 | 5.03 | 11 | 14.97 | 0 |
| glass/04 Ring / Frost | light+mix | apps:light widgets:light+mix tray:light+mix | light | 28 | 6.83 | 11 | 13.73 | 0 |
| glass/05 Fluted / Frost | light+mix | apps:light widgets:light+mix tray:light+mix | light | 28 | 6.83 | 11 | 12.83 | 0 |
| glass/06 Window light / Frost | dark | one ink | dark | 28 | 5.03 | 11 | 10.86 | 0 |
| nature/03 Pine mist / Frost | dark+mix | one ink | light | 28 | 5.03 | 11 | 11.78 | 0 |
| nature/04 Still lake / Frost | light | one ink | light+mix | 28 | 6.83 | 11 | 10.54 | 0 |
| nature/05 Open sea / Frost | light+mix | apps:light widgets:light+mix tray:light+mix | light | 28 | 6.83 | 11 | 12.65 | 0 |
| cities/03 Fog towers / Frost | dark | one ink | dark | 28 | 5.03 | 11 | 13.7 | 0 |
| cities/04 Sunrise / Frost | light | one ink | light+mix | 28 | 6.83 | 11 | 10.44 | 0 |
| cities/05 Bridge at dusk / Frost | light+mix | apps:dark+mix widgets:light+mix tray:light | dark+mix | 28 | 5.03 | 11 | 11.26 | 0 |
| space/02 Planet rise / Frost | light+mix | apps:light+mix widgets:light tray:light+mix | light+mix | 28 | 6.83 | 11 | 8.27 | 0 |
| minimal/01 Horizon / Frost | dark | one ink | dark | 28 | 5.03 | 11 | 12.19 | 0 |
| minimal/03 Morning fog / Frost | dark | one ink | dark | 28 | 5.03 | 11 | 14.69 | 0 |
| minimal/05 Arcs / Frost | dark+mix | one ink | dark+mix | 28 | 5.03 | 11 | 12.68 | 0 |
| minimal/06 Sage wave / Frost | light | one ink | light+mix | 28 | 6.83 | 11 | 8.79 | 0 |
| classics/01 Glass petals / Frost | light+mix | apps:light+mix widgets:dark+mix tray:light+mix | dark+mix | 28 | 5.03 | 11 | 12.97 | 0 |
| classics/02 Glass petals light / Frost | dark | one ink | dark | 28 | 5.03 | 11 | 13.81 | 0 |
| focus/01 Focus ribbons / Frost | dark | one ink | dark+mix | 28 | 5.03 | 11 | 12.85 | 0 |
| focus/02 Focus glass / Frost | dark+mix | apps:dark widgets:dark+mix tray:dark | dark | 28 | 5.03 | 11 | 12.37 | 0 |
| focus/03 Focus waves / Frost | dark | one ink | dark | 28 | 5.03 | 11 | 11.37 | 0 |
| game/02 Game glass / Frost | light+mix | apps:light widgets:light+mix tray:light+mix | light | 28 | 6.83 | 11 | 14.46 | 0 |
| game/03 Game waves / Frost | light+mix | apps:light widgets:light+mix tray:light | light+mix | 28 | 6.83 | 11 | 15.02 | 0 |
| stream/01 Stream ribbons / Frost | light+mix | apps:light widgets:light tray:light+mix | light | 28 | 6.83 | 11 | 12.44 | 0 |
| stream/02 Stream glass / Frost | light+mix | apps:light+mix widgets:light+mix tray:light | light+mix | 28 | 6.83 | 11 | 11.58 | 0 |
| stream/03 Stream waves / Frost | dark | one ink | dark | 28 | 5.03 | 11 | 13.53 | 0 |
| chill/01 Chill ribbons / Frost | dark+mix | one ink | dark | 28 | 5.03 | 11 | 11.24 | 0 |
| chill/02 Chill glass / Frost | dark+mix | one ink | dark | 28 | 5.03 | 11 | 11.16 | 0 |
| chill/03 Chill waves / Frost | dark | one ink | dark | 28 | 5.03 | 11 | 12.82 | 0 |
| night/01 Night ribbons / Frost | light | one ink | dark+mix | 28 | 6.83 | 11 | 9.94 | 0 |
| night/02 Night glass / Frost | light | one ink | light+mix | 28 | 6.83 | 11 | 9.57 | 0 |
| night/03 Night waves / Frost | dark | one ink | dark | 28 | 5.03 | 11 | 9.8 | 0 |
| code/01 Code ribbons / Frost | light | apps:light+mix widgets:light tray:light | light | 28 | 6.83 | 11 | 14.26 | 0 |
| create/01 Create ribbons / Frost | dark | one ink | dark | 28 | 5.03 | 11 | 11.22 | 0 |
| create/02 Create glass / Frost | dark | one ink | dark | 28 | 5.03 | 11 | 12.54 | 0 |
| create/03 Create waves / Frost | dark | one ink | dark | 28 | 5.03 | 11 | 10.87 | 0 |
| own Desktop own / Solid | light | one ink | light | 28 | 6.83 | 11 | 12.87 | 0 |
| abstract/01 Silk / Solid | dark+mix | apps:light+mix widgets:dark+mix tray:dark+mix | dark+mix | 28 | 6.83 | 11 | 11.72 | 0 |
| abstract/02 Terracotta flow / Solid | dark+mix | apps:light+mix widgets:dark tray:dark+mix | light+mix | 28 | 6.83 | 11 | 11.84 | 0 |
| abstract/03 Paper suns / Solid | light+mix | apps:dark widgets:dark+mix tray:light | dark | 28 | 6.83 | 11 | 13.03 | 0 |
| abstract/04 Copper flow / Solid | light+mix | apps:light widgets:light+mix tray:light+mix | light | 28 | 6.83 | 11 | 13.24 | 0 |
| abstract/05 Ember / Solid | dark+mix | apps:dark+mix widgets:dark tray:light+mix | dark+mix | 28 | 6.83 | 11 | 13.2 | 0 |
| glass/01 Pebble / Solid | dark+mix | apps:dark widgets:dark tray:dark+mix | dark | 28 | 6.83 | 11 | 12.54 | 0 |
| glass/02 Drops / Solid | light+mix | apps:light widgets:light tray:dark+mix | light | 28 | 6.83 | 11 | 12.15 | 0 |
| glass/03 Lens / Solid | dark | one ink | dark | 28 | 6.83 | 11 | 10.67 | 0 |
| glass/04 Ring / Solid | light+mix | apps:light widgets:light+mix tray:light+mix | light | 28 | 6.83 | 11 | 12.55 | 0 |
| glass/05 Fluted / Solid | light+mix | apps:light widgets:light+mix tray:light+mix | light | 28 | 6.83 | 11 | 12.4 | 0 |
| glass/06 Window light / Solid | dark | one ink | dark | 28 | 6.83 | 11 | 11.6 | 0 |
| nature/03 Pine mist / Solid | dark+mix | one ink | light | 28 | 6.83 | 11 | 11.87 | 0 |
| nature/04 Still lake / Solid | light | one ink | light+mix | 28 | 6.83 | 11 | 12.55 | 0 |
| nature/05 Open sea / Solid | light+mix | apps:light widgets:light+mix tray:light+mix | light | 28 | 6.83 | 11 | 12.9 | 0 |
| cities/03 Fog towers / Solid | dark | one ink | dark | 28 | 6.83 | 11 | 10.98 | 0 |
| cities/04 Sunrise / Solid | light | one ink | light+mix | 28 | 6.83 | 11 | 12.79 | 0 |
| cities/05 Bridge at dusk / Solid | light+mix | apps:dark+mix widgets:light+mix tray:light | dark+mix | 28 | 6.83 | 11 | 12.43 | 0 |
| space/02 Planet rise / Solid | light+mix | apps:light+mix widgets:light tray:light+mix | light+mix | 28 | 6.83 | 11 | 12.56 | 0 |
| minimal/01 Horizon / Solid | dark | one ink | dark | 28 | 6.83 | 11 | 11.27 | 0 |
| minimal/03 Morning fog / Solid | dark | one ink | dark | 28 | 6.83 | 11 | 11 | 0 |
| minimal/05 Arcs / Solid | dark+mix | one ink | dark+mix | 28 | 6.83 | 11 | 10.8 | 0 |
| minimal/06 Sage wave / Solid | light | one ink | light+mix | 28 | 6.83 | 11 | 12.21 | 0 |
| classics/01 Glass petals / Solid | light+mix | apps:light+mix widgets:dark+mix tray:light+mix | dark+mix | 28 | 6.83 | 11 | 12.7 | 0 |
| classics/02 Glass petals light / Solid | dark | one ink | dark | 28 | 6.83 | 11 | 10.83 | 0 |
| focus/01 Focus ribbons / Solid | dark | one ink | dark+mix | 28 | 6.83 | 11 | 11.03 | 0 |
| focus/02 Focus glass / Solid | dark+mix | apps:dark widgets:dark+mix tray:dark | dark | 28 | 6.83 | 11 | 11.18 | 0 |
| focus/03 Focus waves / Solid | dark | one ink | dark | 28 | 6.83 | 11 | 11.37 | 0 |
| game/02 Game glass / Solid | light+mix | apps:light widgets:light+mix tray:light+mix | light | 28 | 6.83 | 11 | 13.48 | 0 |
| game/03 Game waves / Solid | light+mix | apps:light widgets:light+mix tray:light | light+mix | 28 | 6.83 | 11 | 13.29 | 0 |
| stream/01 Stream ribbons / Solid | light+mix | apps:light widgets:light tray:light+mix | light | 28 | 6.83 | 11 | 11.67 | 0 |
| stream/02 Stream glass / Solid | light+mix | apps:light+mix widgets:light+mix tray:light | light+mix | 28 | 6.83 | 11 | 13.27 | 0 |
| stream/03 Stream waves / Solid | dark | one ink | dark | 28 | 6.83 | 11 | 11.04 | 0 |
| chill/01 Chill ribbons / Solid | dark+mix | one ink | dark | 28 | 6.83 | 11 | 11.32 | 0 |
| chill/02 Chill glass / Solid | dark+mix | one ink | dark | 28 | 6.83 | 11 | 11.15 | 0 |
| chill/03 Chill waves / Solid | dark | one ink | dark | 28 | 6.83 | 11 | 11.1 | 0 |
| night/01 Night ribbons / Solid | light | one ink | dark+mix | 28 | 6.83 | 11 | 13.4 | 0 |
| night/02 Night glass / Solid | light | one ink | light+mix | 28 | 6.83 | 11 | 13.36 | 0 |
| night/03 Night waves / Solid | dark | one ink | dark | 28 | 6.83 | 11 | 11.73 | 0 |
| code/01 Code ribbons / Solid | light | apps:light+mix widgets:light tray:light | light | 28 | 6.83 | 11 | 13.36 | 0 |
| create/01 Create ribbons / Solid | dark | one ink | dark | 28 | 6.83 | 11 | 10.91 | 0 |
| create/02 Create glass / Solid | dark | one ink | dark | 28 | 6.83 | 11 | 10.91 | 0 |
| create/03 Create waves / Solid | dark | one ink | dark | 28 | 6.83 | 11 | 11.51 | 0 |

### The round 15 matrix, after (full first screen)

| Configuration | Texts | Lowest text | Glyphs | Lowest glyph | Dock + keys lowest (text / glyph) | Below |
|---|---|---|---|---|---|---|
| Glass petals light (Desktop) / Clear / picker open | 89 | 5.03 (Clear Kaleo Dock desktop) | 27 | 4.84 | 5.03 / 9.25 | 0 |
| Silk (Desktop) / Clear / picker open | 88 | 5.03 (Clear Kaleo Dock desktop) | 27 | 4.84 | 5.03 / 12 | 0 |
| Night ribbons (Desktop) / Clear / picker open | 88 | 5.03 (Clear Kaleo Dock desktop) | 26 | 4.84 | 6.67 / 6.77 | 0 |
| Copper flow (Desktop) / Clear / picker open | 88 | 5.03 (Mara Ilse Kaleo Dock Island, back to top) | 27 | 4.84 | 6.67 / 11.2 | 0 |
| Game ribbons (Desktop) / Clear / picker open | 88 | 5.03 (Clear Kaleo Dock desktop) | 26 | 4.75 | 6.67 / 16.59 | 0 |
| Pebble (Desktop) / Clear / picker open | 88 | 5.03 (Clear Kaleo Dock desktop) | 27 | 4.84 | 5.03 / 9.38 | 0 |
| Blue window (Desktop) / Clear / picker open | 89 | 5.03 (Clear Kaleo Dock desktop) | 27 | 4.84 | 6.67 / 11.06 | 0 |
| desktop / Clear | 82 | 5.03 (Clear Kaleo Dock desktop) | 25 | 4.84 | 6.83 / 11.22 | 0 |
| focus / Clear | 81 | 4.59 (Clear Kaleo Dock desktop) | 26 | 4.59 | 4.59 / 9.94 | 0 |
| game / Clear | 83 | 5.94 (Clear Kaleo Dock desktop) | 24 | 3.47 | 7.26 / 3.47 | 0 |
| stream / Clear | 81 | 5 (Windows finally Kaleo Dock desktop) | 25 | 4.84 | 9.23 / 5.73 | 0 |
| chill / Clear | 81 | 4.64 (Scenes for Windows 10 and 11. Pick a moo Kaleo Dock desktop) | 25 | 4.38 | 4.69 / 6.21 | 0 |
| night / Clear | 81 | 7.09 (FAQ Site) | 26 | 4.84 | 8.96 / 10.58 | 0 |
| code / Clear | 81 | 5.57 (Clear Kaleo Dock desktop) | 27 | 4.84 | 8.59 / 11 | 0 |
| create / Clear | 81 | 5.4 (Clear Kaleo Dock desktop) | 27 | 3.52 | 5.4 / 3.52 | 0 |
| Glass petals light (Desktop) / Clear | 82 | 5.03 (Clear Kaleo Dock desktop) | 25 | 4.84 | 5.03 / 9.25 | 0 |
| Silk (Desktop) / Clear | 82 | 5.03 (Clear Kaleo Dock desktop) | 25 | 4.84 | 5.03 / 12 | 0 |
| Night ribbons (Desktop) / Clear | 82 | 5.03 (Clear Kaleo Dock desktop) | 25 | 4.84 | 6.83 / 6.77 | 0 |
| Copper flow (Desktop) / Clear | 82 | 5.03 (Mara Ilse Kaleo Dock Island, back to top) | 25 | 4.84 | 6.83 / 11.2 | 0 |
| Game ribbons (Desktop) / Clear | 82 | 5.03 (Clear Kaleo Dock desktop) | 25 | 4.75 | 6.83 / 16.59 | 0 |
| Pebble (Desktop) / Clear | 82 | 5.03 (Clear Kaleo Dock desktop) | 25 | 4.84 | 5.03 / 9.38 | 0 |
| desktop / Prism | 82 | 5.03 (Prism Kaleo Dock desktop) | 25 | 4.84 | 6.83 / 11.22 | 0 |
| focus / Prism | 81 | 4.59 (Prism Kaleo Dock desktop) | 26 | 4.59 | 4.59 / 9.94 | 0 |
| game / Prism | 83 | 5.94 (Prism Kaleo Dock desktop) | 24 | 3.47 | 7.26 / 3.47 | 0 |
| stream / Prism | 81 | 5 (Windows finally Kaleo Dock desktop) | 25 | 4.84 | 9.23 / 5.73 | 0 |
| chill / Prism | 81 | 4.64 (Scenes for Windows 10 and 11. Pick a moo Kaleo Dock desktop) | 25 | 4.38 | 4.69 / 6.21 | 0 |
| night / Prism | 81 | 7.09 (FAQ Site) | 26 | 4.84 | 8.96 / 10.58 | 0 |
| code / Prism | 81 | 5.57 (Prism Kaleo Dock desktop) | 27 | 4.84 | 8.59 / 11 | 0 |
| create / Prism | 81 | 5.4 (Prism Kaleo Dock desktop) | 27 | 3.52 | 5.4 / 3.52 | 0 |
| Glass petals light (Desktop) / Prism | 82 | 5.03 (Prism Kaleo Dock desktop) | 25 | 4.84 | 5.03 / 9.25 | 0 |
| Silk (Desktop) / Prism | 82 | 5.03 (Prism Kaleo Dock desktop) | 25 | 4.84 | 5.03 / 12 | 0 |
| Night ribbons (Desktop) / Prism | 82 | 5.03 (Prism Kaleo Dock desktop) | 25 | 4.84 | 6.83 / 6.77 | 0 |
| Copper flow (Desktop) / Prism | 82 | 5.03 (Mara Ilse Kaleo Dock Island, back to top) | 25 | 4.84 | 6.83 / 11.2 | 0 |
| Game ribbons (Desktop) / Prism | 82 | 5.03 (Prism Kaleo Dock desktop) | 25 | 4.75 | 6.83 / 16.59 | 0 |
| Pebble (Desktop) / Prism | 82 | 5.03 (Prism Kaleo Dock desktop) | 25 | 4.84 | 5.03 / 9.38 | 0 |
| desktop / Frost | 82 | 5.03 (Frost Kaleo Dock desktop) | 25 | 4.84 | 6.83 / 13.31 | 0 |
| focus / Frost | 81 | 4.59 (Frost Kaleo Dock desktop) | 26 | 4.59 | 4.59 / 13.78 | 0 |
| game / Frost | 83 | 5.94 (Frost Kaleo Dock desktop) | 24 | 4.84 | 8.37 / 5.25 | 0 |
| stream / Frost | 81 | 5 (Windows finally Kaleo Dock desktop) | 25 | 4.84 | 10.48 / 11.65 | 0 |
| chill / Frost | 81 | 4.64 (Scenes for Windows 10 and 11. Pick a moo Kaleo Dock desktop) | 25 | 4.77 | 4.69 / 11.26 | 0 |
| night / Frost | 81 | 9.48 (Alt Kaleo Dock desktop) | 26 | 4.84 | 9.88 / 12.88 | 0 |
| code / Frost | 81 | 5.57 (Frost Kaleo Dock desktop) | 27 | 4.84 | 8.59 / 11 | 0 |
| create / Frost | 81 | 5.4 (Frost Kaleo Dock desktop) | 27 | 3.52 | 5.4 / 3.52 | 0 |
| Glass petals light (Desktop) / Frost | 82 | 5.03 (Frost Kaleo Dock desktop) | 25 | 4.84 | 5.03 / 13.81 | 0 |
| Silk (Desktop) / Frost | 82 | 5.03 (Frost Kaleo Dock desktop) | 25 | 4.84 | 5.03 / 13.69 | 0 |
| Night ribbons (Desktop) / Frost | 82 | 5.03 (Frost Kaleo Dock desktop) | 25 | 4.84 | 6.83 / 9.94 | 0 |
| Copper flow (Desktop) / Frost | 82 | 5.03 (Mara Ilse Kaleo Dock Island, back to top) | 25 | 4.84 | 6.83 / 13.87 | 0 |
| Game ribbons (Desktop) / Frost | 82 | 5.03 (Frost Kaleo Dock desktop) | 25 | 4.84 | 6.83 / 16.79 | 0 |
| Pebble (Desktop) / Frost | 82 | 5.03 (Frost Kaleo Dock desktop) | 25 | 4.84 | 5.03 / 13.41 | 0 |
| desktop / Solid | 82 | 5.03 (Solid Kaleo Dock desktop) | 25 | 4.84 | 6.83 / 12.87 | 0 |
| focus / Solid | 81 | 4.59 (Solid Kaleo Dock desktop) | 26 | 4.59 | 7.07 / 10.87 | 0 |
| game / Solid | 83 | 5.94 (Solid Kaleo Dock desktop) | 24 | 4.84 | 8.37 / 6.13 | 0 |
| stream / Solid | 81 | 5 (Windows finally Kaleo Dock desktop) | 25 | 4.84 | 10.48 / 13.24 | 0 |
| chill / Solid | 81 | 4.58 (Solid Kaleo Dock desktop) | 25 | 4.77 | 7.6 / 12.12 | 0 |
| night / Solid | 81 | 9.67 (Solid Kaleo Dock desktop) | 26 | 4.84 | 10.29 / 12.87 | 0 |
| code / Solid | 81 | 5.57 (Solid Kaleo Dock desktop) | 27 | 4.84 | 8.59 / 11 | 0 |
| create / Solid | 81 | 5.28 (Solid Kaleo Dock desktop) | 27 | 3.52 | 8.16 / 3.52 | 0 |
| Glass petals light (Desktop) / Solid | 82 | 5.03 (Solid Kaleo Dock desktop) | 25 | 4.84 | 6.83 / 10.83 | 0 |
| Silk (Desktop) / Solid | 82 | 5.03 (Solid Kaleo Dock desktop) | 25 | 4.84 | 6.83 / 11.72 | 0 |
| Night ribbons (Desktop) / Solid | 82 | 5.03 (Solid Kaleo Dock desktop) | 25 | 4.84 | 6.83 / 13.4 | 0 |
| Copper flow (Desktop) / Solid | 82 | 5.03 (Solid Kaleo Dock desktop) | 25 | 4.84 | 6.83 / 13.24 | 0 |
| Game ribbons (Desktop) / Solid | 82 | 5.03 (Solid Kaleo Dock desktop) | 25 | 4.84 | 6.83 / 13.48 | 0 |
| Pebble (Desktop) / Solid | 82 | 5.03 (Solid Kaleo Dock desktop) | 25 | 4.84 | 6.83 / 12.54 | 0 |

## Screenshots (`docs/review/round-16/legibility/`)
Before (0cdce14) and after, 1440x900, Clear: `<wallpaper>-clear-<before|after>-full.jpg` (the first screen), `-dock.png` and `-keys.png` (close-ups).
- Warm light: `paper-suns-*` (the dock took one light ink and a dark slab over the cream end; after, the apps and widgets take dark ink on clear glass, the tray light ink on dark glass) and `terracotta-flow-*`.
- Dark: `copper-flow-*`; dark and busy: `dusk-skyline-*` (Edit).
- Mixed: `silk-*`, `glass-petals-*`.
- After only, in Frost and Solid: `<wallpaper>-frost-after-*`, `<wallpaper>-solid-after-*`.
- `battery-states.png` (above).
