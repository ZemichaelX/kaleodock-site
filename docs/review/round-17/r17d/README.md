# Round 17d: the rest of the Scene-switch stutter

The owner's GPU test of 9f49111 (round 17c): 50 to 51 fps, 5 long tasks, 60+ frames over
33 ms per 16 switches, with Long Animation Frames pointing at five places. **Before** below is
that commit, **after** is this round; production builds, signup card on, CPU throttled 4x
(CDP), 16 switches (Alt+1..7, Alt+0, twice, 1.2 s apart) after a warm pass (`switch4x.js`).
This machine renders in software (SwiftShader), so its fps is low for both and says nothing
about a GPU; forced layout and style work are CPU and compare directly.

## The owner's five findings

1. **Framer's frameloop read step (forced 10 to 30 ms, once 143 ms).** Two things started a
   Framer layout update on every switch:
   - the Scene keys' pill (`layoutId`): now a plain transform from key rects cached by a
     ResizeObserver (`SceneKeys.tsx`): x and scaleX (FLIP), the radius corrected, no Framer
     layout. Before the first measure it sits in the active key, as on first paint;
   - the dock's items: a switch swaps the apps, and every item mounting or leaving makes
     Framer re-measure (its `componentDidMount` calls `root.didUpdate()`, and a leaving
     item's presence change snapshots), whatever its `layoutDependency`. The dock's layout
     animations are now on in edit mode only (`Dock.tsx`, `layouts`), where they matter:
     neighbours still slide into a removed item's gap (`behaviour` check below).
   Framer measurements on a switch: **0** (`forced-reads-after.txt`).
2. **React commit forced layout (31.9 ms):** the Scene keys' pill and the dock items above
   (Framer's `getSnapshotBeforeUpdate`). Gone with them.
3. **The smooth-scroll library's ResizeObserver (24 ms):** Lenis's `autoResize` is off; we
   resize it at idle, at least a second after the last switch, and on window resizes
   (`smoothScroll.tsx`).
4. **The unattributed callback (6 to 15 ms):** Framer's frame loop (rAF) running the update
   from 1 and 2; with those gone nothing forces there. What remains are idle-time reads of
   1 to 3 ms (the legibility settle, the deferred Lenis resize).
5. **watchGpu (65 ms, not forced):** it called `gl.flush()` right after placing its fence,
   which submits the frame's GPU work synchronously inside our script; the browser flushes at
   the end of the frame anyway. Removed (`engine.ts`).

## The switch frame's restyle

- Chrome's invalidation tracking (`invalid2.js`) and an element census (`census2.js`): the
  token write restyled 879 elements per switch: the hero (448), the section under the pinned
  hero (326, unparked straight away by the "one screen ahead" observer) and the nav.
- Parked sections already have `content-visibility: hidden` (they skip style). Now they stay
  parked while switching: one comes back when it is within a quarter screen of the viewport,
  the rest at idle, one per idle slot, after 1.5 s without a switch (`sceneVars.ts`). Before,
  every parked section came back one per frame right after each switch: a dozen heavy
  frames per switch. The switch frame now restyles **554** elements (the hero and the nav).
- Selector matching is not the cost (`selstats.js`: 176 ms over 8 switches unthrottled).
- Scrolling down right after quick switches: no frame shows a parked (blank) section
  (`blank.js`: 0 of 439 frames).
- The wallpaper change is an opacity crossfade (unchanged).

## Results (switch4x-css.txt, switch4x-webgl.txt)

| CPU 4x, per 16 switches | fps | long tasks (max) | forced > 5 ms | frame style + layout |
|---|---|---|---|---|
| before, CSS glass | 13.2 to 14.4 | 78 to 96 (287 to 377 ms) | 17 to 19 | 5,748 to 6,025 ms |
| after, CSS glass | 17.9 to 20.1 | 35 to 49 (213 to 317 ms) | **0** | 3,547 to 3,805 ms |
| before, WebGL | 2.5 to 2.9 | 62 to 70 | 18 | 2,515 to 2,881 ms |
| after, WebGL | 2.4 to 2.6 | 46 to 55 | **0** | 1,569 to 1,916 ms |

Frames over 33 ms: before 251 to 258, after 289 to 303 with CSS glass; every frame here is
over 33 ms at 4x on a software renderer, and the after build draws more of them (higher fps).

Layout reads timed during 16 switches (`forced.js`, CPU 4x): before 372 ms over 1,016 reads
(Framer's update 308 ms, Lenis 23 ms); after 7 ms over 373 reads, all at idle.
