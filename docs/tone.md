# Text tone: the contract

Round 25, from the owner: dark text on a dark background must not be able to happen anywhere.
This is how the site decides the colour of text, for every page, every Scene, every wallpaper.

## Words

- **Surface**: anything text sits on. A section, a page header, a card, a glass panel, a menu,
  the nav, the dock, the Island, the back-to-top button.
- **Tone**: what a surface looks like behind its text. `light` (a light surface: dark ink) or
  `dark` (a dark surface: light ink).
- **Ink**: the text colour. It always follows from the tone, never the other way round.

## 1. Every surface declares its tone

A surface declares `data-tone="light"` or `data-tone="dark"` in the server HTML. Examples:

| Surface | Where it is declared |
| --- | --- |
| The page root (`.experience`) | `Experience.tsx` (the Scene's page tone), `PageShell.tsx` (`light`) |
| Every section with a fixed tone | the `<section>` beside `SECTION_DARK` / `SECTION_LIGHT` |
| The /widgets header, its desks | `WidgetsPage.tsx`, `Desk.tsx` |
| The /wallpapers header's glass | `WallpaperHeader.tsx` (each `Glass` declares its own) |
| The nav and the phone menu | `TopNav.tsx` (group `nav`) |
| Back to top | `BackToTop.tsx` (group `page`) |
| The hero's desktop (the Island, the hero card and the widgets sit in it) | `Hero.tsx`, `.desktop` (group `desk`) |
| The hero's dock zone (the dock, the Scene keys, the hint) | `Hero.tsx`, `display: contents` wrappers (group `dock`) |
| Drawn docks, desks and previews | `DockFace.tsx`, `deskKit.tsx`, `MoreSections.tsx`, `DockSearch.tsx` |
| Flyouts and the dock's toast | `Flyout.tsx`, `Toast.tsx` (the dock's tone when they open) |

A component that draws a fixed picture declares its tone from its props in its render, in the
same commit that draws the picture (a drawn dock for a Scene, a desk on a known wallpaper).

`data-tone` takes only `light` and `dark` as a surface tone. (The widget frame's `data-tone` on
text spans, `primary`, `secondary` and so on, is a different thing: a text role inside a widget.)

## 2. Ink comes only from the token file

`src/app/tone.css` is the one token file for text colour. For each tone it sets the ink tokens
on the surface: `--ink`, `--ink-rgb`, `--ink-2`, `--ink-3`, `--ink-4`, `--chip`, the page ones
(`--page-ink`, `--page-ink-2`, `--page-ink-3`, `--page-line`), the phone menu's (`--menu-ink`,
`--menu-ink-2`, `--menu-chip`), and `color: var(--ink)`. Text reads those tokens and nothing else.
Every surface redeclares every derived token, because a custom property built from another is
resolved where it is declared.

Also in the token file, because they depend on the tone:

- `--protect`, the protection fill for floating surfaces: Light as the Figma (62% over the
  glass's own 10%: 66% in all), Dark stronger than the Figma's 55% (72% in all; 64% measured
  4.3:1 for the nav's active link over the brightest desks on /widgets);
- `--mix-fill`, the Figma fill for a hero pane over a part light, part dark patch (66%, 64%);
- `--clear-rgb`, the CSS glass's clear fill (the launch card, the site pills, the desk widgets,
  each at its own alpha): of the surface's own tone, never the page's;
- `--nav-active` and `--nav-active-rim` (Figma nav/active 713:71626, nav/active-rim 713:71627),
  the nav's active link pill, and the phone menu's current page;
- the Fan lockup's colours on its surface (`FanLockup tone="surface"`);
- the glass fallback fill per glass style (`--glass-fb`), the segmented pill (`--wq-pill`);
- the Solid glass style: every glass surface is dark, whatever is behind it.

The Scene's page ink keeps its hue: the root carries `--tint-light-rgb` or `--tint-dark-rgb`
(`src/lib/tint.ts`), and the tokens use it in place of the neutral ink for that tone. Sections
with a fixed tone (`.sec-dark`, `.sec-light`) drop the tint.

Components may derive steps from the tone (`rgb(var(--ink-rgb) / 0.86)` for the dock's
secondary text), never a colour of their own for text.

Nothing in JS picks an ink. The old pickers are gone: `TopNav`'s `useNavTone`, its luminance
check of the Scene's page ink and its inline ink tokens, `navLegStore`, `deskInkStore`,
`inkTokens()`, the boot script's nav ink CSS (`data-boot-nav`), `data-wall-clash`,
`data-wall-ink`, `data-leg-ink`, `data-ink` and `data-page-tone`.

## 3. Tone at first paint

The server HTML has every surface's tone. What depends on the visitor is set by the one head
script, `HERO_BOOT_SCRIPT` (`src/lib/heroBoot.ts`), inlined in the root layout and run before
the first paint on every route. Today one thing depends on the visitor at first paint: the home
page on a dark system opens on the Desktop's night pair, so the script gives the `desk`, `dock`
and `nav` groups the night pair's tones as the parser reaches them (a MutationObserver callback
runs before the browser can paint the element it reports). React renders those attributes as
constants (`suppressHydrationWarning`), so it never writes them back.

Not at first paint, on purpose:

- a wallpaper the visitor picked is not on screen at first paint (it fades in once decoded), so
  its tone comes when it is painted (rule 4);
- the launched preview (`?checkout=1`) changes the nav's button, not a tone;
- the system theme changes no other page (they are light pages).

## 4. One writer

`writeTones()` in `src/lib/tone.ts` is the only code that changes a `data-tone` at runtime. It
runs at one moment: when a new wallpaper or Scene is more than half painted.

- A Scene switch: `applySceneToRoot` (`sceneVars.ts`) writes the page tone and, for the Scene's
  own wallpaper, the desk and dock tones, from `whenWallHalf` (`wallInk.ts`: the WebGL mix
  crossing 0.5 or the CSS fade passing half). Then each measured element (`heroLegibility.ts`).
- A wallpaper pick: `HeroCustomWall` at the frame the pick is past half (`engine.whenPainted`
  or the layer's own fade).
- The /wallpapers header: in the commit that paints its new wallpaper (the nav's tone).
- Under the same wallpaper, when the layout moved what is behind a measured element (a resize,
  a panel, a desktop widget dragged): `heroLegibility`'s settle pass and `Layers.tsx`.

Round 25b: the ink changes at that moment as one piece, with no crossfade of its own (the
120 ms crossfade of round 24b put grey text over the wallpaper, and Tailwind's colour transitions
on the Glass switch and the Scene keys left the old ink on the new glass for 150 ms). Nothing on
the hero or the nav transitions its text colour, and a fill drawn from the ink (the Edit button)
changes with it. The WebGL glass reads each pane's tone as it draws, and the engine now runs the
writer before it paints that frame, so the glass's tint and the ink change in the same frame.
Selection pills under light ink (the Scene keys, the Glass switch, the Edit tray's segments)
move to their option at once: sliding, they left that ink on bare glass for a few frames.
Before the first switch is painted, the hero's outputs stay on the Scene the page opened on
(`HeroCustomWall`; they followed the Scene in state, whose commit lands long before its
wallpaper). Writes are attribute writes only, and only where the value changes: no layout reads
on the scroll or switch paths. The settle pass gets its boxes from a
one-shot IntersectionObserver (the browser's own rendering step), so measuring never forces a
restyle either.

Groups change together, as one piece: `page` (the root, back to top), `nav` (the nav, its menu),
`desk` (the hero's desktop), `dock` (the hero's dock zone; it also keys the dock's glass tint,
`html[data-wall-tone]`). The nav follows its own measured patch of the hero when known, else the
desk.

## 5. Floating surfaces

The nav (logo, links, button), the phone menu and back to top never rely on what is under them
being one tone. Each is its own glass surface with the protection fill of its own tone
(`--protect`), so its ink holds 4.5:1 over anything, black or white included. It changes tone
only as one piece, through the writer, never per letter and never while scrolling.

- The nav's tone (round 25c, owner): what is under its middle at the current scroll, on every
  page. Surfaces the nav can sit over are bands: every `section`, `header` and `footer` with a
  `data-tone`, and anything marked `data-band` ("measured": the home hero and the /wallpapers
  header, whose tone is their measured wallpaper; "light" or "dark": a fixed one, the closing
  band; empty: "my data-tone", the /widgets desks). Over no band, the page's own tone.
  `src/lib/navBand.ts` watches them with one IntersectionObserver whose root is the line through
  the nav's middle (42 px down on phones, 46 px from 768), so it reads no layout while
  scrolling; the innermost band on the line wins, and its tone goes through `writeTones`
  (`navBand`). Over a "measured" band the nav keeps round 25's rule: the hero's measured patch
  (`nav`), else the desk's tone, or the /wallpapers header's top (`navTone`). The server HTML
  still has a first-paint tone (`TopNav tone`, `PageShell navTone`, the boot script on home).
- The nav's fill (round 25c): its own tone's, never a blend of the two. `--nav-fill` (tone.css:
  Dark near-black at 55%, Light off-white at 62%, the Figma guard) over the glass's own
  `--nav-base` (20%, 10%). The ink-driven glass fill (`--gc-fill`) and `--protect` no longer
  apply to the nav; the phone menu and back to top keep `--protect`. Solid keeps its opaque
  dark glass. Because the tone follows what is under it, the dark fill only sits over dark
  content and the light fill over light: no mid-grey slab. The docs pages' 90% page glass past
  their header is gone; /thanks keeps its blur without the colour boost.
- The nav's active link (Figma Nav Active, nav/active 713:71626 and nav/active-rim 713:71627):
  `--nav-active` fill with a 1px `--nav-active-rim` (Light #F8F6F1 60% and #16181B 60%, Dark
  #FBFAF7 12% and 48%). Docs stays active on /changelog and /roadmap.
- The one clear moment: the home nav at rest at the very top, over the hero's wallpaper
  (`data-clear`), unless the measured band behind it is part light, part dark
  (`data-tone-mix`). From the first pixel of scroll it takes its fill (--nav-fill), through a
  scroll-driven animation (no script, so it holds in the first frames and on a reload part way
  down).
- The phone menu: the nav's tone, the protection fill.
- Back to top: the page's tone, the protection fill.
- The dock's menus (round 25b): the tray flyouts (`.td-pop`), the notification toast
  (`.td-toast`), the wallpaper picker
  (`.wpk-panel`) and the Edit tray (`.edit-tray`) open over any part of any wallpaper: the
  protection fill of their tone, and their secondary text in `--ink-2` (no ink at part opacity).

Pieces drawn over a part light, part dark picture take the Figma fill for mixed content
(`--mix-fill`, 66% light, 64% dark): the More than a taskbar cards' small UI (`.mtt .kg`), the
Before and after labels and handle (`.ba-tag`) and the /wallpapers header's dock
(`.wph-dockrow`). On /widgets each desk's cards take a veil for their wallpaper (`DESK_WALL` in
`desks.ts`, `--wpg-veil`): the fill's alpha, raised only where the wallpaper is busy under them.

## 6. Checking it

- `docs/review/round-25/tone/scripts/tone-probe.js`: contrast measured from screenshots (the text
  hidden, the pixels behind each glyph run, the computed ink over each pixel): the nav while
  scrolling /wallpapers, the nav over every desk on /widgets at four sizes, back to top over
  every section, the phone menu, the hero and the nav through the 8 Scene switches and two
  wallpaper picks, and the first frames on five routes in light and dark system themes.
  4.5:1 for text, 3:1 for display text and icons.
- The lint and the CI contrast test (another round) enforce rules 1, 2 and 4.

## Moved onto the contract (round 25b)

- The teaser kit (`.kt-dark`, `.kt-light`) and the Scenes section's desks (`.md-tone-dark`,
  `.md-tone-light`) are tone surfaces in `tone.css`; their own tokens in globals.css are their
  glass, wells and lines only (the kit keeps its own `--chip` and `--wq-pill`). The desks'
  tertiary ink is the tone's `--ink-3` (it was 42% of the ink).
- The widget detail view (`.wdv-card`) and the widgets page's desk cards take their ink from
  their `data-tone` (the card's, the desk's); `--wq-ink` is gone.
- The glass style previews (`.lw-glass`) take the card's tone (they were dark on a dark Scene).
- Windows' desktop icon labels take their wallpaper's tone (`DesktopIcons tone`); on the dark
  one a small plate of the Dark protection fill (55%) sits behind the white label (no halo held
  the stock blue's bloom).
- The CSS glass of the hero (launch card, pills, desk widgets, the Scenes hint) takes the fill of
  its own tone, the one its ink comes from (it followed `.experience[data-tone]` before), and the
  mixed fill over a mixed patch. A glass fill never fades on a change of tone (only into WebGL):
  the ink changes at once, so the fill has to as well.
- The ink of a CSS-glass Scene switch waits for the new layer to pass half even when the safety
  net fires (`wallInk.ts`): a late-mounting layer had the net change the ink at 7%.

## Slow machines (round 25b, CI runners)

- A tone write made between the canvas's frames waits for its next paint (`engine.beforePaint`),
  and the canvas's first paint of a switch is that switch's ink moment, so the WebGL panes' tint
  always changes in the frame the ink does.
- No glass fill fades: `.glass` and the desk widgets (`.kit-hover`) ease no background, since the
  ink never eases.
- While the wallpaper crossfades, the hero's clear panes take up to 30% more of their tone base
  (most at the half): two wallpapers at once are mixed content. CSS glass on the hero desk is
  20% / 30% (what the WebGL panes draw there).
- The Scenes hint is CSS glass with WebGL too, with the mixed-content fill (`tone.css`): its words
  and width change on every switch and a WebGL pane lagged them.
- A wallpaper with nothing worked out yet gives the hero's measured elements the mixed fill.
- A glass pane that has just mounted (the 390 Glass tray as the Edit overlay closes) keeps its
  CSS glass until the frame WebGL first draws it (`data-gl-pending`, engine.ts `syncPending`).
  One way only: panes fading out and back in on a switch don't take it back.
- The Scenes hint's plain keycap (Alt) uses its tone's `--protect` fill, not a tint of its own ink.

## Still outside the contract

The /wallpapers header glass (`--kd-ink-*`), the dock's tooltip and the mock app windows
(`hero/apps.tsx`, `apps2.tsx`, `windows.tsx`): fixed-tone surfaces with their own tokens beside
them. The widget frame's `--wf-*` steps are derived from the surface's `--ink`, as rule 2 allows.
