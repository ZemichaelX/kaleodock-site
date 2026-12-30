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

- `--glass-guard`, the one guard (round 25c, below): Figma's `glass/guard`, a mode of the glass's
  top fill (it replaces the clear fill, never sits on it): Light 62%, Dark 55%. The nav's fill,
  mixed patches and floating surfaces all take it; no surface has a per-wallpaper veil;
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
the first paint on every route. Since KD-663 (30 Dec) the hero opens on the light Four petals for
everyone, so only a saved Desktop pick changes it. With `NIGHT_FOLLOWS_SYSTEM` on
(`src/lib/nightPair.ts`) the home page on a dark system opens on the Desktop's night pair, so the script gives the `desk`, `dock`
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

## 5. One glass, one guard (round 25c, owner)

Every glass surface is the one recipe (Glass Clear, Figma 389:20358, and its Prism, Frost and
Solid values), WebGL where it runs, CSS where it does not. No surface gets a fill of its own.
Where text needs help, the glass takes the guard and nothing else:

- `glass/guard` (Figma VariableID:756:33238, the Guard mode of `surface/cover`): Light 62% of
  the tone base (#fbfaf7), Dark 55% (#0e1014). A mode of the same top fill (owner, round 25c):
  it replaces `glass/clear` (10%, 20%), it is not added to it. In CSS, `--glass-guard` in
  `tone.css`: Light `rgb(251 250 247 / 0.62)`, Dark `rgb(14 16 20 / 0.55)`. The WebGL glass draws
  the same (engine.ts, 0.62 / 0.55). No per-wallpaper desk veil (round 9's, WebGL and CSS, is gone).
- It goes on a mixed patch: the wallpaper under the surface is part light, part dark
  (`heroLegibility.ts` measures it and `data-tone-mix` marks it), exactly as Figma's dock does.
  A wallpaper with nothing worked out yet counts as mixed.
- Floating surfaces sit over any part of anything, so they are a mixed patch by definition:
  the phone menu, back to top, the dock's menus and toast, and the Scenes hint (a toast over
  the desk, `data-floating`, which the WebGL glass reads too) take the guard. The nav's fill is the guard of its tone.
- Pictures of mixed content take it too: the More than a taskbar cards' small UI, the Before
  and after labels, the /wallpapers header's dock.
- The desk widgets are clear glass (10% / 20%) like every hero pane, with the guard over a
  mixed patch. The Scenes hint is a WebGL pane again, our glass (it keeps its CSS glass until
  WebGL first draws it, `data-gl-pending`), with the guard as a floating surface.
- Contrast misses of under 0.2 in a single mid-animation frame are reported, not chased. A
  miss in settled state is a bug, and the fix is the guard rule, never a one-off fill.

Rims: Clear, Frost and Solid keep the recipe's ring (Light 55% all round; Dark 22%, 10%, 3%).
Prism (round 25c, owner): top off-white 55% Light / 22% Dark, sides the Scene's accent at 30%,
bottom the accent at 6%. A drawn dock face wears its own finish's ring whatever the page's style.

## 6. Floating surfaces

The nav (logo, links, button), the phone menu and back to top never rely on what is under them
being one tone. Each is its own glass surface with the guard of its own tone
(`--glass-guard`), so its ink holds 4.5:1 over anything. It changes tone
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
- The nav's tone in time (round 25c): picked on every scroll, native or Lenis, in the frame the
  page moves, from band spans measured at the next scroll after anything changed size (never in
  a ResizeObserver callback). Dark only when the band under the line is dark across the nav's
  whole width; `data-band="mixed"` (rows of pictures in a dark section) means Light, because the
  Light guard holds both inks over dark and the Dark guard does not hold over light.
- The nav's fill (round 25c): its own tone's, never a blend of the two: `--glass-guard`
  (Dark near-black at 55%, Light off-white at 62%, the Figma guard, in place of the glass's
  clear fill). The phone menu and back to top take the same guard. Solid keeps its opaque
  dark glass. Because the tone follows what is under it, the dark fill only sits over dark
  content and the light fill over light: no mid-grey slab. The docs pages' 90% page glass past
  their header is gone; /thanks keeps its blur without the colour boost.
- The nav's active link (Figma Nav Active, nav/active 713:71626 and nav/active-rim 713:71627):
  `--nav-active` fill with a 1px `--nav-active-rim` (Light #F8F6F1 60% and #16181B 60%, Dark
  #FBFAF7 12% and 48%). Docs stays active on /changelog and /roadmap.
- The one clear moment: the home nav at rest at the very top, over the hero's wallpaper
  (`data-clear`), unless the measured band behind it is part light, part dark
  (`data-tone-mix`). From the first pixel of scroll it takes its fill (--glass-guard), through a
  scroll-driven animation (no script, so it holds in the first frames and on a reload part way
  down).
- The phone menu: the nav's tone, the guard.
- Back to top: the page's tone, the guard.
- The dock's menus (round 25b): the tray flyouts (`.td-pop`), the notification toast
  (`.td-toast`), the wallpaper picker
  (`.wpk-panel`) and the Edit tray (`.edit-tray`) open over any part of any wallpaper: the
  guard of their tone, and their secondary text in `--ink-2` (no ink at part opacity).

Pieces drawn over a part light, part dark picture take the guard (`--glass-guard`): the More
than a taskbar cards' small UI (`.mtt .kg`), the Before and after labels and handle (`.ba-tag`)
and the /wallpapers header's dock (`.wph-dockrow`).

Round 25c (owner): one protection system. The last per-wallpaper veils are gone and each surface
that had one takes the guard where its wallpaper is busy, and the clear glass everywhere else:
- the hero dock and the Scene keys (`.kdock`, `.hk-keys`): clear 10% / 20%, the guard when the
  wallpaper's `veil` is mid or near (`html[data-wall-veil]`), in Clear, Frost and Prism alike;
- the /widgets desk cards: clear 26% / 28% (Figma's Clear/Surface), the guard on a desk marked
  `guard` in `DESK_WALL` (desks.ts, `.wpg-desk[data-guard]`);
- the /wallpapers header card (`.wph-glass`): the guard on a mid or near wallpaper.

## 7. Checking it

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
  guard over a mixed patch. A glass fill never fades on a change of tone (only into WebGL):
  the ink changes at once, so the fill has to as well.
- The ink of a CSS-glass Scene switch waits for the new layer to pass half even when the safety
  net fires (`wallInk.ts`): a late-mounting layer had the net change the ink at 7%.

## Slow machines (round 25b, CI runners)

- A tone write made between the canvas's frames waits for its next paint (`engine.beforePaint`),
  and the canvas's first paint of a switch is that switch's ink moment, so the WebGL panes' tint
  always changes in the frame the ink does.
- No glass fill fades: `.glass` and the desk widgets (`.kit-hover`) ease no background, since the
  ink never eases.
- While the wallpaper crossfades, the hero's clear WebGL panes take up to 30% more of their tone
  base (most at the half): two wallpapers at once are a mixed patch, the guard rule in time,
  for every pane alike. Round 25c measured it (16 switches, 1536, Light and Dark): without it
  14 and 25 measurements failed mid-crossfade, with it none. Kept.
- Round 25c (owner): the CSS glass (`?nogl=1`, a browser without WebGL) does the same, so both
  renderers behave alike: src/lib/glass/cssXfade.ts fades a `::before` of the tone base under each
  clear hero pane through `1.2·s·(1−s)` of the wallpaper's fade (its duration and easing), on the
  Scene and the custom wallpaper crossfades. CI shard 26 (Chill to Night, 1440 Light, CSS glass)
  read 4.20 and 4.48 at 350 ms without it, 0 failing with it.
- Round 25c: the hero desk's CSS glass is the recipe's 10% / 20% again (25b raised it to
  20% / 30%), and the Scenes hint is a WebGL pane again (25b made it CSS glass with a fill of
  its own and a blur over the canvas). The widgets take the guard over a mixed patch, the hint
  as a floating surface.
- A wallpaper with nothing worked out yet gives the hero's measured elements the guard.
- A glass pane that has just mounted (the 390 Glass tray as the Edit overlay closes) keeps its
  CSS glass until the frame WebGL first draws it (`data-gl-pending`, engine.ts `syncPending`).
  Round 25c: "draws it" means this pane, in that frame: a pane past the shader's limit
  (`MAX_RECTS`, now 8: the Glass switch, the hero card, the Island, three widgets and the
  Scenes hint) was never drawn but dropped its CSS glass all the same, and had no glass at all.
  One way only: panes fading out and back in on a switch don't take it back.
- The Scenes hint's plain keycap (Alt) uses its tone's guard, not a tint of its own ink.

## Still outside the contract

The /wallpapers header glass (`--kd-ink-*`), the dock's tooltip and the mock app windows
(`hero/apps.tsx`, `apps2.tsx`, `windows.tsx`): fixed-tone surfaces with their own tokens beside
them. The widget frame's `--wf-*` steps are derived from the surface's `--ink`, as rule 2 allows.
