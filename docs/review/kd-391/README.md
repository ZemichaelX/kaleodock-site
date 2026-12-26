# KD-391: the Desktop's petals clear of the hero on tablets

26 December, the tester's finding: on tablets the hero's chips lay over the glass petals of the
Desktop picture (Four petals, its 16:10 crop): "7-day free trial" at 768x1024, 820x1180, 1024x768
and 1100x800, upright also "Windows 10 and 11" and the form's corner, at 1100x800 the weather card
over a petal's top. Round 25c: UI never sits on the wallpaper's sculpture; re-crop, never move the UI.

## The square crop (hero-1280, 768 to 1279 wide)

Like the Scenes' squares (docs/review/kd-340-342): the petals, at 0.45 of their size in the 16:10
crop, stand in the one room clear in every tablet view (a column at x 0.74 to 0.843 from y 0.625,
above the dock), their caustics falling into the strip to its left. `desktop_square.py light|dark`
builds both: the wall and floor rebuilt as a smooth field from everything round the petals (with the
picture's own grain), the floor drawn out below the new foot (y 0.744), the petals carried over with
their shadow and caustics. KD-393: they are moved as one piece with all their light: the whole band of the
16:10 picture their glow, shadow and caustics lie in (x 400 to the right edge, y 900 to the bottom;
outside it the light is within 2 levels of the wall), with only its wall taken off (the same smooth
wall field the background is built from, made round the whole group, the join included) and nothing
painted or masked inside it. Only the band's own edges fade, where its light has already faded into
the wall: the steps there are at most 2.5 levels, spread over about 40 px. Scaled back up, the band
matches the 16:10 picture at full size, Light and Dark, the floor light on every side included.
Earlier tries masked round the petals: four ovals ending inside the outlines left a hole of wall at
the join, washed white and blue; straight ramps round the floor light left a block of warm light with
a straight top and a corner in Dark, and a brown rim.

The Desktop's crops now include it (`wallFiles.ts`), and from 768 to 1279 wide it wins at any density
or aspect (`wallImages.ts` bandsOf); every other band's preload starts at 1280, so a tablet fetches one file.

![820x1180, Light](square-light-820x1180.jpg)
![1100x800, Light](square-light-1100x800.jpg)
![1024x768, Dark](square-dark-1024x768.jpg)

## The check

`scripts/check-crop-subjects.mjs` looks at the Desktop too (Four petals in Light, at night in Dark),
before launch and after, and fails when the hero's text, form, buttons, chips or widgets cover more
than 1% of a subject (a row of chips is thin: crossing the petals at 820x1180 it covered 4.8% of their
box). The Scenes' crops that already break that rule (Game, Night, Code and Create on tablets, Stream
and Chill at 1280x800 and 1440x900, and others by a few percent) are listed with their share as known,
and fail if it grows; two of the Desktop's short crop are listed too (at 1536x864 the text block's box,
not its words; at 1280x720 before launch the last chip under the green petal, on its light).

Against #52's build (the 16:10 crop on tablets) it fails on exactly the finding: the chips at 768x1024,
810x1080, 820x1180, 834x1194, 1024x768, 1100x800 and 1194x834, the form at 768x1024 and 1024x768,
the widgets at 1024x768 after launch, in Light and Dark. On this branch: 306 pairs, 0 failing.

![The band in the square, scaled back up (top), and in the 16:10 picture (bottom), Light](petals-light-vs-16x10.jpg)
![The same, Dark](petals-dark-vs-16x10.jpg)
