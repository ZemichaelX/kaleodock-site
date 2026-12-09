# Round 18c: the nav through the hero's exit

## The bug (owner, dark system, 1920x1200 at 125%)
At the top the nav was right (light ink, dark glass). From about 9 px of scroll (the hero's
"scrolled" marker) the nav switched to its "over the page" look: the Scene's page ink (dark for
the Desktop Scene, whose page is light #E9EBEC) and a light frost. But what is behind the nav at
that point is still the hero: the card shrinking, and around it the gutter, which by design is the
wallpaper's own blurred glow (Hero.tsx HeroGlow, "a static, pre-blurred copy of the wallpaper
glowing in the gutters"). On a dark system that is the night wallpaper's glow: dark. So the
wordmark and links went near-black on dark (1.2 to 1.3:1) until the black Scenes section reached
the nav.

The gutter is right as designed (it follows the wallpaper; light for Four petals, dark for Four
petals at night). The nav's rule was wrong: "scrolled" is not "over the page".

## Fix (TopNav.tsx)
- The hero (`section#top`) is one more candidate in the nav's band detection (the thin band at the
  nav's middle line that already finds toned sections). While the hero is under that line, the
  nav keeps the hero's ink and glass: the wallpaper's (the legibility reading for the nav, else the
  desktop's ink, else the Scene's). "Over the page" starts only when something else is under it;
  a section scrolling in still wins as soon as it reaches the line.
- Once the home page moves, everything passes behind the nav (the card and its gutter, the Scene
  tiles, a section's edge), so the nav takes the design's protection for a patch that is part light,
  part dark (Figma "Hero legibility": one more fill, Light 62% or Dark 55%, the same rule the hero
  uses for mixed patches). At rest at the top it stays clear glass with its measured ink. Without
  this, even over the black Scenes section the clear glass let bright tiles through (1.6 to 2:1).

## Test (scrollprobe.js, analyze.py, matrix.sh)
Scroll from the top to past the end of the Scenes section: 100 px wheel notches about 12 a second
on desktop (the page's smooth scroll eases between them), about 900 px a second by script on
phones (the wheel doesn't scroll a touch profile). Chrome's screencast records every painted
frame. Per frame and per nav text item (the wordmark, each link, the menu button on phones): the
text as painted (the glyph cores: the brightest or darkest 1% of the pixels in its box, whichever is
further from the background) against the median of the actual pixels in 4 px strips just above and
below it inside the nav. Both from the same frame. (The page's own log of the text colour is kept
as `cr_dom`; it can be a frame off around a change, because the screencast's timestamps trail the
paint.) At 1x the glyph cores of thin strokes read a little low, so the numbers err on the strict
side.

Lowest contrast, dark and light system, 1440x900, 1920x1080, 390x844, normal speed and CPU 4x
(summary.txt, matrix-*.txt):

| build | dark system | light system | frames under 4.5:1 (most in one run) |
|---|---|---|---|
| this fix | 5.5 to 7.0 | 5.56 to 5.75 | 0 |
| main (6352c39) | 1.23 to 1.3 | 1.58 to 1.78 | 187 |
| #19 head (2a03a5f), normal speed | 1.29 to 1.3 | 1.7 to 1.9 | 141 |
| round 16 (9fd5cbd, as merged in #18), normal speed | 1.59 to 1.9 | 1.7 to 1.9 | 104 |

- The dark-system hero-exit bug came with round 17b (the night pair, #19): before it, a dark
  system saw the light Desktop wallpaper.
- The dips over the Scenes section (bright tiles and cards under clear glass, section edges) are
  older: round 16 has them in both schemes.
- Lowest now: a link over the album art in the Scenes demo, 5.5:1 at 1920 with CPU 4x.

Sheets (2x, before and after at the same scroll positions): `nav-scroll-{dark,light}-{1440,390}.png`.
