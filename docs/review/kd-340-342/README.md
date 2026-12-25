# KD-340 to KD-342: the hero's sculpture whole and clear, or out of frame

25 December, the orchestrator's findings on Stream's short desktop crop, Night's and Chill's phone
crops and Focus's square crop. The pictures come from the design packs in the repo; the recipes here
rebuild each file (run from this folder, then `encode.mjs`, then `node scripts/wallpaper-luma-fine.mjs`).

## KD-340: Stream's short crop (hero-1536, 1280 to 1599 wide)

The round 32b crop showed only the tail of the discs at the right edge (about 5% of the frame). The
room the discs may use, measured on the page in every view the crop serves (1280x720, 1366x768,
1512x803, 1536x816 and 1536x864, before and after launch), in the file's own 0 to 1 coordinates:

- right of the text, the form and the chips: from x 0.51 (the chips end at x 0.506 at 1280x720);
- under the widgets (x 0.669 to 0.945): from y 0.70 (they end at y 0.694 at 1280x720);
- above the dock: to y 0.88 (it starts at y 0.886 at 1280x720); the hint sits at x 0.765 and over, from y 0.797.

Under the widgets that leaves 150 px of the 832 px frame. The row's second disc is 85% of the front
one's height, so the discs come in at 0.78 of their size in the hero 1920 render, composited onto
round 32b's plain background (its edge sliver filled from the rows around it; the render's backdrop
takes the background's tone so only the discs and their light carry over; the far end of the row
fades into the dark). `stream_short.py`.

The discs' box in the file is x 0.515 to 0.745, y 0.666 to 0.873. Measured against every UI box in
all ten views: nothing of them under the text, form, chips, buttons, widgets, Scene keys, hint or
dock. Tightest at 1280x720: 12 px from the chips, 9 px above the dock.

![1512x803](stream-1512x803.jpg)
![1280x720](stream-1280x720.jpg)

## KD-342: Focus's square crop (hero-1280, 768 to 1279 wide)

At 1024x768 and 768x1024 the form covered 75 to 78% of the stones. The one room clear in every view
(before and after launch, the widgets at 1024x768, the hint in both) is right of the form and under
the widgets: x 0.74 to 0.87, y 0.625 to 0.725. The old stones are filled out of the floor (from the
rows above and below, so the light rays fade out at the spot), and the stones from the hero 1920 render
stand in that room at 0.28 of their size. `focus_1280.py`. Box x 0.746 to 0.864, y 0.64 to 0.724: under
nothing in the four views.

![1024x768, after launch](focus-1024x768.jpg)
![768x1024](focus-768x1024.jpg)

## KD-341: Night's and Chill's phone crops (hero-390)

The decision of round 25c: where no calm area fits the sculpture, it is cropped out and its light
stays. On a phone the file (780 x 2000) shows nearly its full width, so each is now a full-height
strip of its hero 1920 render beside the sculpture: Night x 0.200 to 0.419 (the moon's lower tip is at
0.432; the horizon's glow brightens towards it), Chill x 0.375 to 0.594 (the stone starts at 0.601;
the sunbeams on the wall and floor stay). `phone_strips.py`.

![Night and Chill at 390x844](night-chill-390x844.jpg)

## The check in CI

`scripts/check-crop-subjects.mjs` (job tour-walls): at 11 desktop sizes from 768x1024 to 2560x1440,
each Scene's hero crop as the page shows it, with its subject (SUBJECT in src/lib/wallCrop.ts) at least
90% on screen and covering at least 1% of it (Stream's old short crop: about 0.6%). 77 pairs, 0 failing.
Three tablet misses on the 1440 crop, which only Focus has a square crop to avoid, are listed as known:
Stream at 768x1024 (49% on screen), Chill at 768x1024 (54%), Stream at 1024x768 (89%). It also lists
UI over a subject without failing: today that is mostly the 1440 crop at tablet and 1280x800 sizes.

## Later the same day: KD-354 to KD-356

- **KD-356**: from 1024 to 1279 wide the Glass choice is a row on the widgets' right edge, above them
  (as from 1280), not an upright column at the screen's edge over the clock card. Checked at 1024x768,
  1100x800, 1194x834, 1279x820 and 1280x800, before and after launch, in all 8 Scenes: it overlaps no
  widget, the Island, the text, the form, the chips or the nav.
- **Squares for Stream and Chill** (`square.py`), and Focus's stones smaller (`focus_1280.py 0.237 0.791 0.733`):
  the room clear in every view from 768x1024 to 1279x820 is x 0.74 to 0.843 from y 0.625 (right of the
  chips on upright tablets, inside their visible width; under the widgets on landscape ones; above the
  dock), and below y 0.70 a strip to its left. Stream's row is mirrored so it recedes along that strip;
  Chill is mirrored as a whole, its floor drawn out under the stones. On screen in full at all 8 sizes;
  nothing over Focus's or Stream's; the Scenes hint over Chill's on landscape tablets.
- **KD-354**: Stream's short crop keeps only the front disc's own outline at its left end (`stream_short.py`):
  the clear pane's upright edge and the blurred half disc in front of it are gone.
- The check: 17 sizes, 119 pairs, 0 failing, no known misses; its sliver floor is 0.8% (Focus's stones
  cover 0.9% on tablets).

![Stream at 820x1180](square-stream-820x1180.jpg)
![Chill at 1194x834, after launch](square-chill-1194x834.jpg)
![Focus at 834x1194](square-focus-834x1194.jpg)
![The Glass row at 1194x834](glass-row-1194x834.jpg)

## The next round: KD-354 (the rest), KD-363, KD-364, KD-365

- **KD-354**: a slice of the blurred half lens stayed inside the front disc's rim, cut by a straight
  line: the layer's own left feather (render x 1880 to 1998) crossed the rim (from x 1980). The feather
  is gone, the disc's outline is fitted to its rim (centre 2216, 1657; radii 234 and 425), and the half
  lens goes whole: inside its own right outline (an arc reaching x 2043 at y 1700) nothing is kept, so
  the row's front end is the disc's curve. Both `stream_short.py` and `square.py`.
- **KD-364**: Chill's stones in the square showed a pale rim, plainest at the upper right. The render's
  backdrop was estimated from the darkest of the stones' surroundings (a min filter), so the sunlit wall
  inside the ovals' feather came out lighter than the new wall. Now it is matched from the wall around
  the stones only (`square.py`, a blur that leaves the stones out).
- **KD-365**: the Scenes hint rises one row, 16 px above the Scene keys, when its line is longer than the
  room beside them (upright tablets: "That's Scenes. Alt + 0 brings your desktop back"). Its glass grows
  after the first measure (the new line comes in once the old one has gone), so it now watches its own size.
- **KD-363**: see docs/decisions.md. The Scene grids keep each cell's brightest sample; a patch under light
  ink whose brightest samples pass 0.27 takes protection, and guards are sized by them. Fixed: the refund
  line (820x1180), the weather card (1194x834), the chip (1024x768). The dock's "ENG" over Code at 1024x768
  (4.43:1; its tray reads 0.229 by the brightest samples, too close to what passes at CI's sizes to
  separate): in Code, on a busy strip, the dock's glass takes 64% (the orchestrator's choice: the glass
  thickens where text can't be read).

![Stream's short crop, the front end](stream-front-end.jpg)
![Chill's square, no rim](square-chill-rim.jpg)
![The hint over the keys at 768x1024](hint-768x1024.jpg)
