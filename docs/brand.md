# Kaleo Dock brand system

Two brand assets with two different jobs. They never swap jobs and never share a lockup.

| | The Fan (logo) | Kai (character) |
|---|---|---|
| Job | Says "this is Kaleo Dock" | Gives the product a personality |
| Where | Everywhere the brand is identified | Only in moments |
| Voice | Quiet, fixed, the same every time | Expressive, changes with the Scene |

## 1. The Fan: the logo

Five glass bars fanned from one pin, one bar per Scene. The pin is the Island.

Files in `public/brand/`:
- `kaleo-mark-dark.svg`: colour, for dark backgrounds (default)
- `kaleo-mark-light.svg`: colour, for light backgrounds
- `kaleo-mark-ink.svg` / `kaleo-mark-paper.svg`: one colour, for small or busy places
- `kaleo-app-icon.svg`: the mark in its dark tile (app icon, favicon, social avatar)

Construction (viewBox 0 0 100 100): pin at 22.5, 77.5. Bars are 70 x 15, radius 7.5, rotated 0, -22.5, -45, -67.5, -90 degrees around the pin. Each bar is a `<g data-scene>` so it can be animated.

Bar order, flat to upright, is fixed and never follows the active Scene:
Focus #1F7A6B, Stream #C6F24E (drawn as #9CC72F so it holds on light), Night #F2B45A, Chill #D8542F, Game #FF5A36.

Lockup: mark + "Kaleo Dock" in Funnel Display. "Kaleo" weight 600, "Dock" weight 400 at 62% opacity, letter-spacing -0.03em. The mark is 1.5x the cap height, and the gap is 0.3x the mark.
- Clear space: half the mark's width on every side. Nothing goes inside it, Kai included.
- Minimum size: mark 16px; lockup 96px wide. Below 24px use ink or paper.

Where it goes: nav, favicon (`app/icon.svg`), footer, legal pages, /thanks header, OG and social images, Paddle checkout logo, installer and the app icon. Replace the old `KaleoMark` (three lenses) everywhere.

Motion (logo):
- On page load the nav mark opens once: bars start flat (0 degrees) and rotate to their angles, 0.9s, spring (stiffness 260, damping 18), staggered 40ms from the top bar down.
- On hover it closes about 30% and reopens. It never loops in the UI.
- It may loop only in videos and the full-screen brand moment.
- Under prefers-reduced-motion it's static, fully open.

Don'ts:
- Don't recolour the fan to the active Scene, or to one colour other than ink or paper.
- Don't rotate, flip or reorder the bars, add glow outside the app icon tile, or put it on a busy wallpaper without the tile.
- Don't put Kai inside, on top of or next to the mark.

## 2. Kai: the character

The Island come to life: a glass capsule with eyes. Kai is a character, never a logo.

Files: `public/brand/kai-focus.svg`, `kai-game.svg`, `kai-stream.svg`, `kai-chill.svg`, `kai-night.svg`.
Each has `#kai-body`, `#kai-face` and `#kai-shadow` groups for animation.

Kai always takes the active Scene's colour and mood:
- Focus: open eyes
- Game: determined > <
- Stream: open eyes and a red rec dot
- Chill: happy ^ ^
- Night: sleepy, with a small z
- Code: open eyes, concentrating, with a small text cursor (added 2026-12-02)
- Create: happy ^ ^ with a small spark (added 2026-12-02)

The Fan keeps its five bars: it is the brand mark, not a Scene counter, and doesn't change when Scenes are added.

Where Kai goes (moments only):
- the Scenes switcher on the site (reacts to the chosen Scene)
- 404 page (looking around)
- /thanks (cheering)
- the trial-ended and empty states in the app
- the FAQ "still stuck" line
- loading states, update notes, videos and stickers

Rules:
- One Kai per viewport, at most.
- Kai is never in the nav, favicon, app icon, footer lockup, OG image or checkout. Those belong to the Fan.
- Kai never stands inside a rounded-square tile. The tile is the app icon's shape, and putting Kai in one makes him look like a second logo.
- Kai never sits next to the "Kaleo Dock" wordmark as a lockup.
- Kai sits on surfaces with his shadow: the dock, a card edge, a window top. He doesn't float in empty space.
- His shadow: on light backgrounds, the near-black (#05060A at 45%). On dark backgrounds, the current Scene's accent at about 30% opacity, softly blurred, so the shadow still reads. (Decided 2026-12-01.)
- Alt text is "Kai". The name appears in copy only where he's doing something ("Kai is asleep. Your trial ended.").

Motion (Kai):
- Idle: breathe and bob 2.5px every 3.2s. The shadow shrinks as he lifts.
- Blink every 4 to 6s.
- On a Scene change: squash, swap face and colour, stretch back, 0.35s.
- Under prefers-reduced-motion: static, no blink.

## 3. How they relate

The Fan is the brand. Kai is the Island inside the product. When both are on one page, the Fan stays in its fixed places (nav, footer) and Kai appears once, in a moment, far from the Fan. If you're unsure, use the Fan.
