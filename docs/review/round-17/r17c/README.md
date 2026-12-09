# Round 17c: the Scene-switch stutter, dock heights, prefetch on fast connections

Builds: **PR head** = 9df1e44 (round-17 before 17c) and **this build** (17c), production
builds with the launch signup card on. Same method as the owner's capture: the Long Animation
Frames API during 16 Scene switches (Alt+1..7, Alt+0, twice, 1.2 s apart) after a warm pass
(`loaf-switch.js`). This machine renders in software (SwiftShader), so frame rates here say
nothing about a GPU; forced style and layout is CPU work and shows the same way.

## What forced layout in the switch (and what changed)

Found with `reads-trace.js` (every layout read during switches, with its stack, on a build
without name mangling) and the LoAF capture:

1. **`park()` in `src/lib/sceneVars.ts`** (the owner's 75 ms frame). It wrote the page colour
   and `data-scene` to the root, then read `getBoundingClientRect()` of every section to
   decide what to park: a full-page style and layout in the switch frame.
   Now an IntersectionObserver keeps an "in view" flag per section and a ResizeObserver its
   height (both started at idle after load, `watchSections`); `park()` only reads those
   flags. All root writes happen in one frame with no read after them.
2. **Framer Motion's layout animations on the dock** (the owner's 54 to 58 ms frames, the
   React scheduler task). Every dock item and group has `layout="position"`; Framer measured
   all of them (`MeasureLayoutWithContext.getSnapshotBeforeUpdate` and
   `ProjectionNode.updateLayout`, about 19 elements) in the commit after each Scene change,
   because the dock's apps change per Scene and the items had no `layoutDependency`.
   Now items and groups have a dependency (`useLayoutEpoch` in `Dock.tsx`) that changes when
   the dock is rearranged within a Scene (a resize, entering or leaving edit mode) and stays
   the same across a Scene switch. In edit mode they measure every render as before, so
   neighbours still slide into a removed item's gap (`behaviour.txt`).
3. **The glass-style, Edit tray and tour pills** (`layoutId`) re-rendered with the Scene and
   measured each time: now `layoutDependency` on their own value. The Scene keys' pill keeps
   its slide and measures only when the Scene changes, in the keys' own small commit.
4. **The Island's width reporter** (`IslandShell.tsx`) read `offsetWidth` in a layout effect
   when a new Island cell mounted in the switch's commit: now it takes the width from its
   ResizeObserver's first report (after layout).
5. **The dock app strip**: its scroll handler read `scrollLeft`/`scrollWidth` when a switch
   changed the apps and the row clamped its scroll; and "reveal the added app" treated a
   switch (every id new) as an add and read `offsetLeft`. Now the scroll handler only marks
   the offsets stale (read at the magnifier's next measure), and reveal runs for one added
   app only.
6. **Scroll restore** (`smoothScroll.tsx`) measured section offsets on a 250 ms timer after
   any body resize, which could land in a switch: now measured only when a position is saved.

## Results (loaf-ab-css.txt, loaf-ab-webgl.txt, longtasks-ab.txt)

Per 16 switches, interleaved:

| | scripts forcing > 5 ms | worst forced | total forced | script time | longest script |
|---|---|---|---|---|---|
| PR head, CSS glass | 9, 11, 13 | 31 to 48 ms | 153 to 241 ms | 339 to 584 ms | 46 to 63 ms |
| this build, CSS glass | **0, 0, 0** | **2 to 3 ms** | 2 to 3 ms | 207 to 286 ms | 13 to 40 ms |
| PR head, WebGL forced | 15, 19 | 25 to 26 ms | 290 to 293 ms | 756 to 958 ms | 34 to 40 ms |
| this build, WebGL forced | **0, 0** | **2 to 3 ms** | 25 ms | 533 to 579 ms | 19 to 21 ms |

The WebGL pair ran on the build just before two later changes that read no layout (parking
only sections in view, not half a screen around; the phone hero's dock padding). The WebGL
build's remaining 25 ms is many reads of 1 to 3 ms each (Framer's scroll checks
when the Scene keys' pill moves), none over 5 ms.

Long tasks (over 50 ms) per 16 switches, six interleaved pairs: PR head 1, 0, 0, 1, 1, 2;
this build 2, 1, 1, 2, 0, 0. On this machine they are the switch frame's rendering (style,
paint) on a software renderer, not script (no script over 43 ms); they don't separate the
builds. The owner's GPU decides fps and long tasks.

## Dock heights (docks/)

`DOCK_SIZES` (src/lib/dockSetup.ts): S 48, M 62, L 76 (was 56, 62, 70). Icon, magnified
size and padding scale with the bar from M: S 34 / 46 / 7, L 54 / 72 / 11; the widget chips
and now the tray group (tiles, clock, Wallpaper, Edit) scale with it too (zoom 0.77 and
1.23), and the width budgets count the zoom.

Hero check (`docs/review/round-17/scripts/overlap.js`, DOCK=S|M|L), every Scene at 1440x900,
1920x1080, 1366x768, 1280x720, 1280x800 and 1440x810: 0 overlaps, 0 dock parts outside the
dock, nothing tight, for all three sizes. Smallest clearance: S 20 px, M 18.6 px, L 20 px.
The L dock at 1280x720 first left the pills 4.6 px over the Scene keys (9.4 px at 1366x768);
up to 800 px tall the L dock now takes the next short-screen tier (pills beside the card).
Phones always show the M dock (touch), and now reserve its height whatever size is saved
(the phone hero used the saved size: the dock moved by 14 px per size step).

## Prefetch (prefetch.txt)

The idle prefetch of the Scenes' hero files runs on a fast connection only: not with
Save-Data, and only where `navigator.connection.effectiveType` is 4g (where the browser
doesn't report it, as Safari and Firefox don't, the connection counts as fast). Otherwise a
Scene's file is fetched when its key is pointed at or focused, or when it is switched to.
- 4g: all seven fetched at idle.
- 3G emulated: none at idle; hovering key 3 fetched Stream's.
- Save-Data on: none at idle; hovering key 3 fetched Stream's.
