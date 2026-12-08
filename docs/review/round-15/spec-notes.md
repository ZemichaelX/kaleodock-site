# Round 15: spec notes read from Figma (z9CWaJptH31WsgsGn3m8hi)

## Glass Clear (389:20358), effect style Clear/Surface, fill glass/clear
| token | Light | Dark |
|---|---|---|
| glass/clear (fill) | #fbfaf7 at 10% (#fbfaf71a) | #0e1014 at 20% (#0e101433) |
| rim/edge (1 px stroke inside) | #fbfaf7 at 55% (#fbfaf78c) | #fbfaf7 at 22% (#fbfaf738) |
| rim/highlight (inner shadow 0 1, blur 0.5) | #fbfaf7 at 75% (#fbfaf7bf) | #fbfaf7 at 30% (#fbfaf74d) |
| rim/shade (inner shadow 0 -2, blur 8) | #16181b at 8% (#16181b14) | #000 at 28% (#00000047) |
| shadow/drop (drop 0 12, blur 32) | #16181b at 12% (#16181b1f) | #000 at 28% (#00000047) |
Glass effect: frost 10, refraction 0.9, depth 28, light 0.9 at -45 deg, dispersion 0.08.
Other Dark tokens: ink primary #f4f1ea, secondary #e2ded6, fill/well #f4f1ea14, chip/base #0e101473, line/divider #f4f1ea1f, fill/track #f4f1ea2e, accent/on-mark #16181b.

## Dock (392:21241)
Width = nav: 32 px from each screen edge. Groups: apps (left), widgets (middle), tray + buttons (right); free space between groups. A label hides when a group gap would fall under 16 px.
| screen | width | apps | widgets in order | labels |
|---|---|---|---|---|
| 1920 | 1856 | Start, Search, 8 apps | Focus timer, Calendar, Now playing, Weather, CPU, GitHub streak, To-dos, Network | all |
| 1440 | 1376 | Start, Search, 5 apps | Focus timer, Calendar, Now playing, Weather, CPU | all |
| 1366 | 1302 | Start, Search, 5 apps | Focus timer, Calendar, Now playing, Weather (CPU drops) | all |
| 1280 | 1216 | Start, Search, 5 apps | Focus timer, Calendar, Now playing, Weather | all; group gaps at 16 min |
| 1024 | 960 | Start, Search, 4 apps | Focus timer, Calendar, Now playing, Weather | Calendar becomes a date tile; Now playing keeps art + pause |
| 390 | 358 | Start, 3 apps | none (Focus, music, weather in Control Center) | no labels; Wallpaper and Edit stay |
Drop order: 1 Network, To-dos, GitHub streak (1920 only). 2 CPU. 3 Calendar label. 4 Now playing label. 5 apps after the 4th to overflow. 6 phones: every widget to Control Center.
Search opens inline: field grows from the Search button over the app icons (they fade), Esc on the right; results attached to the field in the same glass, open upward.

## Island (392:21586)
44 tall, radius 22, padding 6 left / 16 right, gap 10. Leading circle 32 (radius 16): album art, or accent-soft (accent 18%) with a 20 px icon; Timer done: accent mark fill with checkmark. Title Text/Title 14/18 SemiBold -0.5%; secondary Text/Caption 11/14 Medium +1% in ink/secondary.
States: Music (Low Tide Study / Mara Ilse + 7-bar waveform, or pause glyph when paused); Timer (18:24 / of 25 min, round 2); Timer done (Timer done / Pasta, 20 min + Dismiss: h32, px14, radius 16, fill/well-strong, 6 px insets, gap 12, padding 6 all round); Charging (82% / Full at 23:10, battery charge icon); App launched (Discord logo / Discord, Launched); Do Not Disturb (alert off / Until 22:00).

## Motion (392:21289), only transform and opacity
| motion | duration | easing | what | reduced |
|---|---|---|---|---|
| Island morph | 420 | spring 420/34 (~cubic-bezier(.2,.8,.2,1)) | 3-slice: caps 22 px translate X by half the width change, middle strip scaleX; old content opacity 1->0 120 ms; new opacity 0->1 + Y 6->0, 260 ms, 60 ms delay | crossfade 150 ms |
| Scene switch | 520 | cubic-bezier(.2,.8,.2,1) | new wallpaper opacity; desk widgets opacity + Y 8->0, 320 ms, 30 ms stagger; dock items translateX (420 spring); accent and ink switch under a page layer that fades out | wallpaper crossfade 200 ms, rest at once |
| Dock hover | 180 | spring 380/30 | icon 1 -> 1.35, neighbours by distance + translateX; glass 3-slice | no magnify; a well fades in, 120 ms |
| Widget hover | 160 | cubic-bezier(.2,.8,.2,1) | Y 0 -> -2; rim-highlight layer 0->1; shadow layer 0.6->1 | rim highlight only 120 ms |
| Toast in | 280 | spring 420/34 | opacity + Y 14->0; text change crossfade + Y 4->0, 180 ms | opacity 150 |
| Toast out | 180 | cubic-bezier(.4,0,1,1) | opacity 1->0, Y 0->8 | opacity 120 |

## Hero with search open (392:21335), 1440
- Every surface uses Clear/Surface: fill glass/clear, 1 px rim/edge border inside, inner shadows (0 -2 8 rim/shade, 0 1 0.5 rim/highlight), drop 0 12 32 shadow/drop. Nav, Island, signup card, pills, widgets: Light tone. Dock and its chips: Dark tone.
- Dock: left 32, top 818, width 1376, padding 8 (right 8, left 10), radius 24. Groups: Apps (gap 6: Start slot 44 with 26 icon; Search field 294 wide x 44 when open), Widgets (separator 1 x 28, gap 10, row gap 6), Tray and buttons (gap 6: tray icons 16 px gap 10 px padding 0 6, then clock 21:27 Text/Title + Sat 5 Dec Caption; separator; Wallpaper button 48 x 44 with 32 x 22 thumb radius 6; Edit button h36 radius 12 fill/well, pl 12 pr 14, Edit 16 icon + Text/Title).
- Dock chips (Dark): h40, radius 20, pl 6 pr 12, gap 8. Focus timer: 28 ring + 18:24 Display S. Calendar - Today: 30 x 32 date tile (fill/well-strong, radius 8: SAT caption in accent text, 5 Text/Title) + "Call with Alex Morgan" 12/16 Medium + "Now, until 22:00" caption. Now playing: 28 art + title 12/16 Medium + artist caption + pause 16. Weather: pl 8, 20 icon + 64° Display S. CPU: px 12, developer board 16 + 24% Display S + 32 x 16 sparkline.
- Search open: field 294 x 44 in the Apps group after Start, radius bottom 14, pl 12 pr 6, gap 8: search 18 icon, query 15 Medium, caret 1.5 x 18 accent, Esc chip (fill/well, radius 8, px 8 py 4, 11 Medium). Results: Light-tone glass panel 294 wide, attached above the field (top -264 from dock top, bottom padding 56 so it wraps the field), radius 20 top / 14 bottom, padding 8, gap 2. Group labels 11 Medium ink-2 (pl 10, pt 8, pb 4): Apps, Files, Web. Rows px 10 py 8, radius 14, gap 10: 24 icon, name 14 Medium, right hint 12 Regular ink-2 (Enter / Downloads / Documents / Ctrl Enter). Selected row: fill/well. Join line 1 px line/divider between field and results.
- Clock M daylight: track 6 tall fill/track; fill accent from 0 to 55.48% (sunrise to sunset of a bar that starts at sunrise and ends at midnight); night segment ink-secondary at 28% from the sunset tick to now; sunset tick 2 x 12 ink-secondary; now marker 14 tall ink-primary pill. Captions "Sunrise 07:05, sunset 16:29" and "4h 58m since sunset" (Caption).
- Focus timer S: header target-arrow 16 + "Focus" 12 Medium ink-2; 100 ring (stroke on 92), progress arc accent; centre "18:24" Funnel Display Medium 24/38 cap-trimmed + "of 25 min" caption.
- Weather S: header partly-cloudy-night 20 + New York 12 Medium ink-2; 64° Display Hero 64; Partly cloudy 12 Medium; H 68° L 55° 12 Medium ink-2.
