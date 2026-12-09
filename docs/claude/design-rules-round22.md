# Design rules and tokens from the design chat (rounds 20 to 22)

Copied from the project decisions log on 2026-12-09 for the Builder. Product facts stay in docs/claude/decisions.md.

## accent/chip token (round 22)
Chips and badges that carry accent/on text (calendar "Now" marker, counters, the Focus desk "21:27" chip) fill with accent/chip, not accent/base. CSS: var(--kd-accent-chip). Same hue as the Scene accent, shifted so accent/on text clears 5.6:1 in every Scene:

| Scene | accent/chip |
|---|---|
| Desktop | #2A5BBA |
| Focus | #1B6A5D |
| Game | #FF5A36 |
| Stream | #9CC72F |
| Chill | #DE6E4F |
| Night | #F2B45A |
| Code | #8D7EF6 |
| Create | #EA6093 |

## Battery tile (round 22)
Collapsed (Icon layout), the Battery tile is the same neutral glass tile as Wi-Fi and Sound, glyph in ink. Amber (level/low) at 22% and below, red (level/critical) at 8% and below. The liquid fill shows only in the Full layout.

## Site design rules (round 20)
- Primary CTA fill = accent/mark of the current Scene. The site loads in Desktop, so at rest every primary CTA is Desktop blue with an off-white label, on light and dark sections alike. A section's wallpaper never changes it. Inside a Scene desk mock, the desk's own Scene applies.
- Wallpaper sculptures and orbs sit only in open wallpaper, never under or over a widget, the dock or text. Fix by re-cropping the image, not by moving UI.
- Horizontal scrollers (tabs, chips, Scene keys at 390): whole items only, ending in a soft fade and a chevron. Never a cut word.
- Thumbnails are simplified illustrations at real size (2 to 4 elements, labels 11px or more), never a scaled-down screen.
- Control Center tiles: the whole tile is the toggle, filled when on. No small switch inside a tile.
- Glass names: Clear, Prism, Frost, Solid. Never "Solid dark".

## Wallpapers (rounds 21 and 22)
- Scene sets, 01 of each: Focus "Sage stones" (light), Game "Red blades" (dark), Stream "Lime discs" (dark), Chill "Apricot glass" (light), Night "Amber crescent" (dark), Code "Glass cubes" (dark), Create "Blush loop" (light).
- Desktop: "Four petals" (light) is the default; "Four petals at night" is its dark pair. The site's Desktop set shows Four petals, Four petals at night and Glass sunrise. Mountains is in the app library only, not on the site.
