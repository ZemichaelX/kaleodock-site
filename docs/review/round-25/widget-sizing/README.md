# Round 25: widget sizing audit

Owner: "Widgets on the desks and in the docks (the hero included) look too big inside their tiles: the Network 84.2, the dock timer and others."

## How it was measured

- `measure.mjs` loads home (hero desk and dock, the seven Scene desks one key at a time, Before and after, Try it, Everyday, the widgets teaser, More than a taskbar, Four kinds of glass, Set up), `/widgets` (cards and a detail view), `/wallpapers` and `/thanks` at 1440x900, 1536x816, 1920x1080 and 390x844. For every widget tile and dock chip it records each text's font size, line height and weight in the tile's own units (the rendered px divided by the tile's scale on screen, so a desk drawn at 1280 and scaled to 0.8 compares at 1x), the tile's scale and the content inset. 757 to 775 instances a run.
- The Figma numbers come from the Widgets page (238:2) component sets, variant `Size=S|M|L|Dock, Style=Clear, Tone=Light`, read with the Plugin API and `get_design_context`. Figma's "Scenes desk" (142:5808) places instances of exactly these components (Network speed S, Clock M, CPU L...), so the desks compare with the same variants.
- `instances-before.json` and `instances-after.json`: each distinct instance (widget, size, where) with its texts as `[text, font-size, weight]`, tile units.
- `crops/`: before and after at deviceScaleFactor 2 (`crops.mjs`).

## Root causes

1. **Three drawings of the same widgets.** The Scene desks and Before and after (`sections/moods/widgets.tsx`, md-* type), Try it's calendar (`tour/deskWidgets.tsx`) and Everyday's tools (`everyday/Tools.tsx`, the teaser kit's KCard) drew their own copies, made before the round 16 WidgetFrame and never moved onto it. Their S values used Display/XL 48 (the frame and Figma: Display/L 36 at S and M), S tiles padded 12 (the frame: 16 from the outer edge), and their rings and heroes were picked per card. That is the "84.2" and most of the list.
2. **Rings took any diameter.** `Ring` (frame/parts.tsx) drew whatever a face asked for: 96 at S and M and 144 at L on Focus timer and Timer, 128 on Sleep timer L, 104 and 200 on the hero's live Focus widget. Figma draws every widget ring in an 88 (S, M) or 120 (L) frame (widget-layout-rules.md says the same).
3. **The time in the Focus timer's ring used the ring style (26)**; Figma sets it at Display/S 18 at every size (the rules' "a time like 18:24 that doesn't fit drops to Display/S 18"). On the hero desk that was a 26 px time in a 96 ring next to the dock.
4. **Game, Stream and 1920 dock chips were two-line chips** (an 18 px value over an 11 px caption in a 40 px chip) where the Figma Dock variants are one line (an 18 value and a 12 unit). The Stream live timer ("the dock timer") and the FPS, GPU and viewer chips looked crowded and big. The hero's own chips (focus timer, calendar, song, weather, CPU) already matched Figma at 18/22 SemiBold, 40 tall.
5. **/thanks drew its dock chips at 44 tall**, radius 16, a 26 ring, the song 12/15 SemiBold (Figma 40, 20, 28, 12/16 Medium).

## What changed

- The desks, Before and after, Try it and Everyday draw the catalogue faces on the WidgetFrame (FrameFace in a glass card with no padding of its own). The live clock, focus timer and song still agree with the dock and the Island: a new `SampleText` context (widgets/detail/context.tsx) lets a host swap a face's sample strings ("21:27", "18:24", "Low Tide Study") for live ones, read by every text part, the header title and the heroes. Everyday's three tools are rebuilt on the frame and still work (the timer pauses, the switch, the note takes typing).
- `Ring` snaps any ring of 80 or more to `RING_PX` (S, M 88; L 120; new in WidgetFrame.tsx). `several` keeps a row of small rings (Headphone battery) as the written exception allows.
- `RingValue time` (hero kind `ringTime`, 18 at every size) for the Focus timer faces, the hero desk's Focus timer and the live Focus widget.
- Dock chips (hero/widgets.tsx): FPS, GPU, Live timer, Viewers, GitHub, To-dos and Network follow their Size=Dock variants, one line, with Figma's widths (WIDGET_WIDTH; the dock's collapse rules read them).
- /thanks chips and the /wallpapers weather chip to the Dock variant sizes. The teaser's Now playing title to Figma's Display/S 18 over a 12 label.
- `scripts/widget-spacing.mjs`: a `ring` check (a ring of 80 or more is 88 at S and M, 120 at L) and the `ringTime` hero size.

## Mismatches found (tile units; Figma at the same size)

Desk widgets (S and M values: Display/L 36; L: Display/XL 48; inset 16 from the outer edge)

| Instance | Element | Figma | Site before | Site after |
|---|---|---|---|---|
| Moods Stream, Network speed S | "84.2" | 36 Medium | 48 Medium | 36 Medium |
| Moods Stream, Network speed S | inset | 16 | 12 | 16 |
| Moods Game and Night, Battery S | "82%" | 36 | 48 | 36 |
| Moods Chill, Headphone battery S | "66%" | 36 | 48 | 36 |
| Moods Night, Keep awake S | "1:40" | 36 | 48 | 36 |
| Moods Code, Dev servers S | "4" | 36 | 48 | 36 |
| Moods Code, GitHub CI S | "Passing" | 18 SemiBold | 26 Medium | 18 SemiBold |
| Moods Stream, Timer S | "12:30" in the ring | 26 Medium, ring 88 | 18 SemiBold, ring 96 | 26 Medium, ring 88 |
| Moods Create, Focus timer S | time in the ring | "18:24" 18 SemiBold, ring 88 | "18" 36 Medium ("min left"), ring 100 | 18 SemiBold, ring 88 |
| Moods Focus, Focus timer M | time in the ring | 18 SemiBold, ring 88 | 26 Medium, ring 132 | 18 SemiBold, ring 88 |
| Moods Chill, Weather M | "64°" | 36 | 64 | 36 |
| Moods Night, Weather L | "64°" | 48 | 64 | 48 |
| Before and after, CPU M | "24%" | 36 | 48 | 36 |
| Before and after, Calendar M | "5" | 36 | 48 | 36 |
| Try it, Calendar M (S on phones) | "5" | 36 | 48 | 36 |
| Try it, Calendar S | inset | 16 | 13 | 16 |
| Everyday, Keep awake S | "1:40" | 36 | 48 | 36 |
| Everyday, Timer S | "12:30" in the ring | 26 Medium, ring 88 | 18 SemiBold, ring 96 | 26 Medium, ring 88 |
| Everyday, Timer, Keep awake, Quick note S | inset | 16 | 13 | 16 |
| Every moods S card (12 kinds) | inset | 16 | 12 | 16 |
| Hero desk, Focus timer S | "18:23" in the ring | 18 SemiBold, ring 88 stroke 8 | 26 Medium, ring 96 stroke 6 | 18 SemiBold, ring 88 stroke 8 |
| Widgets teaser, Now playing M | song title | 18 SemiBold | 14 SemiBold | 18 SemiBold |
| Widgets teaser, Now playing M | artist | 12 Medium | 11 Medium | 12 Medium |

Catalogue faces (/widgets, the detail view, and every desk that draws them)

| Face | Element | Figma | Before | After |
|---|---|---|---|---|
| Focus timer S, M | ring; time | 88; 18 SemiBold | 96; 26 Medium | 88; 18 SemiBold |
| Focus timer L | ring; time | 120; 18 SemiBold | 144; 36 Medium | 120; 18 SemiBold |
| Timer S, M | ring | 88 | 96 | 88 |
| Timer L | ring | 120 | 144 | 120 |
| Sleep timer L | ring | 120 | 128 | 120 |
| Live Focus widget (hero overlays) M, L | ring; time | 88, 120; 18 | 104, 200; 26, 36 | 88, 120; 18 |
| Live Clock widget L | dial | 120 | 128 | 120 |

Dock chips (Figma Size=Dock: 40 tall, values Display/S 18/22 SemiBold, units 12/16 Medium, 8 between parts)

| Chip | Figma | Before | After |
|---|---|---|---|
| Live timer (Stream) | 131 wide, dot 8, "1:24:08" 18 and "live" 12, one line | 112 wide, the time 18 over a "Live" caption 11, two lines | as Figma |
| FPS (Game) | 111, gauge 16, "142" 18, "FPS" 12 | 104, "142" 18 + "FPS" 11 SemiBold over "1% low" 11, two lines | as Figma |
| GPU temperature (Game) | 123, glyph 16, "68°C" 18, "GPU" 12 | 112, glyph 20, value over "GPU temp" 11, two lines | as Figma |
| Viewers (Stream) | 95, eye 16, "1,204" 18 | 108, eye 20, value over "Viewers" 11, two lines | as Figma |
| GitHub streak (1920) | 104, "23" 18, "days" 12 | 112, "14 days" all 18 | as Figma |
| To-dos (1920) | 92, checkbox 16, "4 left" 18 | 96, task list glyph, "3 left" | as Figma |
| Network (1920) | 119, download 16, "84 Mb/s" 18 | 120, "4.2" 18 + "MB/s" 11 | as Figma |
| /thanks chips | 40 tall, radius 20, pad 6/12, ring 28 stroke 3, art 28 round, song 12/16 Medium | 44, 16, 8/12, 26 stroke 2.5, 30 square, 12/15 SemiBold | as Figma |
| /wallpapers weather chip | 8 in beside the glyph, art round | 6, art radius 8 | as Figma |

Matched before and after (no change needed): the hero's Clock M (64), Weather S (36), the hero dock's focus timer (ring 28, "18:24" 18/22 SemiBold, 102 wide), calendar, song, weather and CPU chips, the teaser's other twelve widgets, the dock pictures in More than a taskbar, Four kinds of glass and Set up (the hero's chips, scaled with their picture: 0.46 to 0.50, so 18 px reads as 8.3 to 9 px on screen, exactly the picture's scale).

Left as is, on purpose: Clock S. Figma draws "21:27" at 48; the frame and the rules use the S value style, 36 (the hero's phone desk, the teaser and the catalogue already did; Before and after's phone Clock S was 48 and is now 36 like the others). Smaller than Figma, not bigger.

## Checks

- `node scripts/widget-spacing.mjs --serve=3418 --slack=0,0.02em`: 228 widgets, 1352 variants, 0 failed in both passes (with the new ring rule).
- Clipping: no text closer than 16 to a tile edge, none past a chip's width, at 1440x900, 1536x816, 1920x1080 and 390x844 (measure-after).
- Switch test (`PORTS=3418 RUNS=3 GL=1 node docs/review/round-17/r17d/switch4x.js`): see the final report; this container renders WebGL in SwiftShader at 2 to 7 fps, and the base commit also logs forced style and layout over 5 ms there.
