# Round 25: "More than a taskbar" cards in motion

Code: `src/components/sections/moreThanTaskbar/` (`loop.ts` the clock, `art.tsx` the pictures and their loops, `cards.css` the motion, `MoreThanTaskbar.tsx` the wells).

## What each card does

| Card | Loop | Rest / reduced-motion still |
| --- | --- | --- |
| Scenes | Desktop, then Focus to Create: the Scene's card wallpaper fades in over the last (520 ms), the name chip on its accent rises in, the brighter key well slides to the key. The pill takes the wallpaper's tone (dark glass, or light glass on Focus, Chill, Create), the two pills crossfading. | The Scene that is on (Desktop on the lake) |
| Island | `kit/IslandShell` (the hero's 3-slice morph) through Music, Timer, Charging, App launched (Figma), Do Not Disturb | Music |
| Search in the dock | Results for "fig" on the field, cleared to an empty field ("Search"), f, fi, fig typed (text swapped with `content`), results rise again (spring) | Results for "fig" |
| Control Center | The real `Panel`: Do not disturb on, Night light on, Bluetooth off, then each back; the pointer rests on the next tile first | Panel at its first state |
| Tray | The pointer picks Slack out of Hidden icons, drags it down to the dock, drops it (pinned, count 8 to 7), it comes back | Mid-drag, the slot dashed |
| Notifications | Slack toast rises 14 px and fades in, its countdown runs, it sinks 8 px and fades; then a Teams toast | Slack toast, countdown at 60% |
| Window previews | The hover well and the close button go Docs, Inbox, Docs, Pricing under the pointer | Docs hovered |
| Every screen | Still | |

Only transform and opacity transition. Text (query, tray count) is swapped, not animated. Hidden glass is `visibility: hidden` outright (never transitioned). The Control Center's Panel runs inside `MotionConfig reducedMotion="always"` so its glyph springs do not run in script every frame (the tiles' CSS motion stays).

## Scheduling

One `setTimeout` chain for every card (`loop.ts`); a step is written as `data-mtt-step` on the well (three cards also take it as React state). One IntersectionObserver for all wells; `visibilitychange` pauses all. Cards take turns, one at a time: on phones (< 768 px) the most visible card; from 768 px the turn goes round the cards on screen in grid order, passing on when a loop is back at rest (Scenes and Island after about 6 s). The pointer shows only on the card that plays. Reduced motion: nothing registers; the still step is rendered.

Why one at a time on wide screens: with all seven (and with two) playing, every frame redrew some glass blur and the 1440 runs lost 2/3 of their fps with 1.5 to 7 s of LoAF blocking (round-24 build: 0.1 to 0.5 s). One at a time measures like the still cards. `behaviour.txt` checks: on/off screen, tab hidden, turn order, phones, reduced.

## Measurements (CPU 4x, 20 s on screen, swiftshader GL, `?glassdebug&glassguard=off`)

The machine ran other agents' builds and browsers (load average 8 to 20 on 4 cores), so runs swing a lot. Every comparison is interleaved run by run.

- `longtasks-ab-1440.txt`: round-24 build vs this branch, grid centred. Long tasks 108/95/72 vs 109/78/81 (load 8), 122/112/119 vs 126/130/111 (load 16). LoAF counts alike.
- `longtasks-ab-390.txt`: Search card centred (the phone's playing card). Mixed: one session 17/13/32 vs 35/39/116, others alike. 
- `run-vs-paused-*.txt`: this branch with the cards playing (A) vs the same page with the clock paused (B). 1440: long tasks 122/132/124 vs 130/131/124; 390: 123/110/116 vs 131/125/136. The motion adds no long tasks; its cost shows as a lower rAF rate while glass moves (compositor/GPU time in swiftshader), not as main-thread tasks.
- Long-task attribution (`scripts/longtask.js`): no LoAF script from the cards' chunk; the top entries are the page's 1 s clock, the glass engine's wallpaper decode and React's scheduler.
- 16-switch test (`switch16-before.txt`, `switch16-after.txt`, `PORTS=3419 RUNS=3 GL=1`): the section is not mounted during the test (`scripts/mounted.js`: 0 wells after Alt+1..7, Alt+0). Forced style/layout over 5 ms: before 1, 1, 0; after 1, 1, 0 and 1, 0, 0, all from pre-existing callbacks (an idle callback in the main chunk, React's scheduler), the same as the round-24 build under this load.

## Pictures

- `strips/<card>-1440.jpg`, `strips/<card>-390.jpg`: a frame every 400 ms, each card alone on screen so it holds the turn.
- `turns-1440.mp4`: about 55 s of the grid at 1440 x 900, the turn going round.
- `section-1440.jpg`, `section-1536.jpg`, `section-1920.jpg`, `section-390.jpg`, `reduced-1440.jpg`.
