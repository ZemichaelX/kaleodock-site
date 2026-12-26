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
their shadow and caustics. KD-393: their backdrop is that same smooth wall field (built round the whole
petal group, their join included), so subtracting it leaves the petals whole; at full size they look
as in the 16:10 picture, joined, same colours, clean outlines. A first try estimated it from the layer
round four ovals that ended inside the outlines: the join came out as a hole of wall, washed white and
blue, and the green petal's outline went soft. Their light on the floor and the wall (the warm glow
and the caustics) comes over through one soft oval round the group, so it fades out on every side: a
mask with straight ramps left a block of warm light with a straight top and a corner to the right of
the red petal in Dark, and a brown rim round the petals.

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

![The petals in the square (left) and in the 16:10 crop (right), Light](petals-light-vs-16x10.jpg)
![The same, Dark](petals-dark-vs-16x10.jpg)
![Dark: the floor light before (left, a block with a straight top) and after (right, a soft fade)](floor-dark-before-after.jpg)
