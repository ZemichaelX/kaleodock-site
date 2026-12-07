# Site rebuild handoff (Marketing site page, design sign-off 2026-12-07)

For the Builder chat. The owner signed off on the design on 7 Dec 2026, and the site gets rebuilt from it. This doc lists every frame on the Marketing site page with its node IDs, the components, type styles, colour tokens and wallpapers each one uses, what changed against the live site, and the two launch states.

- Figma file: https://www.figma.com/design/z9CWaJptH31WsgsGn3m8hi (fileKey `z9CWaJptH31WsgsGn3m8hi`), page "Marketing site" (238:3). Widget components are on page "Widgets" (238:2). Icons and logos are on page "Foundations" (57:2).
- Live site repo: github.com/ZemichaelX/kaleodock-site. I compared against main at d6873dd (round 13).
- Sample moment everywhere: Sat 5 Dec 2026, 21:27, New York. Every dock clock reads 21:27 Sat 5 Dec.

## 1. Keep these live-site behaviours exactly

| Behaviour | Where it lives now | Rule |
|---|---|---|
| Loops signup | `src/lib/launch.ts` (`LOOPS_FORM_URL` from `NEXT_PUBLIC_LOOPS_FORM_URL`, `signupOpen`) | One form: hero card, Pricing, and the closing band on every page. No welcome email. Without the env var the form and the buttons that lead to it stay hidden. |
| LAUNCHED flag | `src/lib/launch.ts` (`LAUNCHED = false`) | Pre-launch: every Buy and Download trial button reads "Get the launch email" and scrolls to the form. At launch, one switch brings back Buy and Free trial (section 4). |
| Pricing constant | `src/lib/pricing.ts` (`LAUNCH_PRICE 6.99`, `REGULAR_PRICE 9.99`, `LAUNCH_WINDOW_DAYS 14`, `PRICE_LINE`) | Every price string comes from `PRICE_LINE`: "$6.99 for the first 14 days after launch, then $9.99". No strike-through, no countdown. Check that no hard-coded old price is left in the copy. |
| Five Island states | `src/components/hero/Island.tsx`, `src/components/sections/everyday/IslandMoments.tsx` | Only now playing, timer or pomodoro (including "Timer done"), charging, app launched and Do Not Disturb. Never calls, meetings, downloads, branch or CPU, FPS, GPU, live timer or viewers. Section 3 has the mapping. |
| `?capture=1` | `src/lib/capture.ts`, `src/lib/captureScript.ts`, `globals.css` | Hides the nav, the hero card and anything marked `data-capture-hide` before first paint. The hero desk fills the viewport and stays fully live. |

## 2. Foundations

### Type (text styles in Figma)
Fonts: Funnel Display for headings, Funnel Sans for UI and body, JetBrains Mono only for code content. Never Inter.

| Style | Spec | Used for |
|---|---|---|
| Site/Hero | Funnel Display Medium 84/80, -3.5% | Hero headline 1440 |
| Site/Hero phone | Funnel Display Medium 46/46, -3% | Hero headline 390 |
| Site/H2 | Funnel Display Medium 56/58, -3% | Section titles 1440 |
| Site/H2 phone | Funnel Display Medium 36/38, -2.5% | Section titles 390 |
| Site/H3 | Funnel Display Medium 28/32, -1.5% | Card titles (The Island, Control Center, Light on your PC) |
| Site/Price | Funnel Display Medium 96/92, -4% | "$6.99" in Pricing 1440 |
| Site/Display Hero, L, M, S | 64/60, 36/38, 26/30, 18/22 (S is SemiBold) | Site numbers and small headings (price on 390, band headline, setup step numbers). The same as the widget Display styles, but without cap trim. |
| Site/Lead | Funnel Sans Regular 19/28, -0.5% | Section subtitles |
| Site/Body | Funnel Sans Regular 16/24 | Body |
| Site/Body long | Funnel Sans Regular 17/28 | Legal pages body (new) |
| Site/Small | Funnel Sans Regular 14/20 | Captions, notes |
| Site/Nav | Funnel Sans Medium 14/20 | Nav links |
| Site/Button | Funnel Sans SemiBold 15/20, -0.5% | Buttons |
| Text/Title 14/18, Text/Body 13/18, Text/Label 12/16, Text/Caption 11/14 | Funnel Sans | Inside widgets, dock, Island and pills |
| Display/Hero 64/60, XL 48/48, L 36/38, M 26/30, S 18/22 | Funnel Display, cap-height trim | Widget numbers only. In CSS: `text-box: trim-both cap alphabetic` or an equivalent offset. |
| Code/XL, L, M, S | JetBrains Mono 18/24, 13/20, 12/18, 11/16 | Code content in widgets |

### Colour tokens (variables, web code syntax)
Collections: Kaleo - Primitives, Kaleo - Tone (Light, Dark), Kaleo - Scene (7 Scenes plus Desktop), Kaleo - Space. The site uses Scene mode "Desktop".

`page/base` `--kd-page-base`, `page/raised` `--kd-page-raised`, `page/line` `--kd-page-line`, `ink/primary` `--kd-ink-primary`, `ink/secondary` `--kd-ink-secondary`, `ink/tertiary` `--kd-ink-tertiary`, `accent/mark` `--kd-accent-mark`, `accent/on-mark` `--kd-accent-on-mark`, `accent/text` `--kd-accent-text`, `accent/glow` `--kd-accent-glow` (Scene collection), `glass/clear` `--kd-glass-clear`, `glass/prism` `--kd-glass-prism`, `glass/frost` `--kd-glass-frost`, `glass/solid` `--kd-glass-solid`, `rim/edge` `--kd-rim-edge`, `fill/well` `--kd-fill-well`, `fill/well-strong` `--kd-fill-well-strong`, `fill/track` `--kd-fill-track`, `line/divider` `--kd-line-divider`, `chip/base` `--kd-chip-base`.

Rules: never #FFFFFF. Glass tint stays at 22 to 28% for AA. Light-tone status colours were darkened for AA: state/up #0F6340, state/warn #6A4208, state/down #9A2B18.

### Site components (section "Site components", 118:727)
Site nav 121:73 (Launch=Before default, Launch=After), Island 121:124, Launch button 283:46832 (Size L and S), Launch signup 283:46852 (Default, Success), Buy button 121:11, Site button 121:20, Site pill 239:14975 (Style Glass and Soft), Glass switcher 135:1631, Dock button 135:1644, Control Center 135:1645, Wallpaper picker 135:1843, Edit tray 135:2186 (Desktop, Phone), Scene key 121:139, FAQ row 121:151, Windows 11 taskbar 135:2307, Desktop icon 155:6315, Tray tile 155:6524. Also App icon/* (Chrome 119:24, VS Code 119:36, Spotify 119:39, Discord 119:42, Steam 119:47, Notion 119:51, Figma 119:58, OBS 119:62), Logo/Kaleo Dock fan 119:9 and fan - paper 119:17, and System icon/Start 121:21.

The Island component 121:124 has exactly five variants, State = Music, Timer, Charging, App launched, Do Not Disturb. Music also has two booleans: Waveform (default on) and Paused (shows the pause glyph instead of the waveform). The old Meeting, Download and Game variants are in Archive ("Island v0 states - not in v1"). Don't build them.

Widgets come from the Widgets page component sets: S 164x164, M 344x164, L 344x344; Clear, Prism, Frost and Solid; Light and Dark. Sizes are S, M and L only. Heads-up: the live catalog uses s, m and w shapes, so it needs to move to S, M and L.

## 3. Island per Scene (matches the live site)

| Scene | Island |
|---|---|
| Desktop (no Scene) | Music: Low Tide Study, Mara Ilse, waveform |
| Focus | Timer: 18:24, Focus, round 2 of 4 |
| Game | Music |
| Stream | Do Not Disturb, "Alerts held" |
| Chill | Music |
| Night | Do Not Disturb, "Until 07:00" (the live site's "Quiet until 07:00" moon pill can stay) |
| Code | Music |
| Create | Timer (focus) |
| Try it, Control Center and Edit chapters | Music, paused (the same song as the tour) |
| Useful every day, The Island card | A stack of App launched ("Discord, Launched"), Music, Timer and Charging |

## 4. Pre-launch and After launch

Pre-launch (`LAUNCHED = false`) is what the Home, Widgets, Wallpapers and Legal frames show:
- Nav: Site nav Launch=Before, "Get the launch email" on the right.
- Hero: the Launch signup card with the email field, "Notify me", and the price line. Pills: 7-day free trial, One payment, lifetime, 14-day refund, Windows 10 and 11.
- Set up in a minute: Launch button "Get the launch email" (node 370:58102 at 1440, 370:58106 at 390). It scrolls to the hero form. (Changed: it used to read "Download free trial".)
- Pricing: "Pay once. Keep it." with the Launch signup.
- Closing band on every page: "Be there on launch day." with the Launch signup.
- The hero wallpaper option frames (section 218:6404) use the same pre-launch hero.

After launch (`LAUNCHED = true`) is shown in section "Home - After launch" (283:46997): Home - After launch - 1440 (283:46998) and 390 (283:47164).
- Nav: Launch=After, Free trial and Buy.
- Hero (283:46999 / 283:47165): Download free trial (Site button) and Buy Kaleo Dock (Buy button).
- Pricing (283:47074 / 283:47193): Buy Kaleo Dock plus "7-day free trial with every feature".
- Closing CTA "Try it free for 7 days." (283:47122 / 283:47228): Download free trial and Buy.
- Set up in a minute goes back to "Download free trial" after launch.
- Note 283:47989 on the canvas says the same.

## 5. Wallpapers

The site uses only the Wallpapers page section "Site wallpapers - kaleodock.com" (109:2). The two marked hidden stay hidden (`cities/02`, `cities/06`). Existing files are in `public/painted/<set>/NN.webp` (manifest order).

New image files to export from Figma (node fill, 2x):

| Image | Figma node | Suggested file |
|---|---|---|
| Hero desktop wallpaper "Glass sunrise", 1440 | 122:38 (Home hero frame fill) | `public/painted/hero/glass-sunrise.webp` |
| Glass sunrise, phone crop | 127:1080 | `public/painted/hero/glass-sunrise-phone.webp` |
| Before and after, the "before" Windows desktop painting | 144:4555 (1440), 146:5977 (390) | `public/painted/before/desktop.webp`, `desktop-phone.webp` |
| Closing band "Night glass", wide 1376x210 | 125:1240 | `public/painted/band/night-glass-wide.webp` |
| Closing band, mobile 358x400 | 128:1665 | `public/painted/band/night-glass-phone.webp` |
| Pricing backdrop (also the Widgets page and Legal headers) | 125:1132 | `public/painted/backdrop/pricing.webp` |
| Windows classics 01 Glass petals (dark) | Wallpapers page 311:4 | `public/painted/classics/01.webp` plus `-thumb` |
| Windows classics 02 Glass petals light | 311:6 | `public/painted/classics/02.webp` |
| Windows classics 03 Blue window | 311:8 | `public/painted/classics/03.webp` |

After adding files, run `scripts/wallpaper-tone.mjs` and add the "classics" set to the manifest and `CATEGORIES`.

Section wallpapers when no Scene is on (keep `SECTION_WALL` in `src/lib/sectionWalls.ts`):

| Section | Wallpaper |
|---|---|
| Hero | Glass sunrise (new). The live site still draws the Mountains landscape shader for Desktop. |
| Seven moods | Each Scene's desk uses that Scene's own set; the 1440 preview shows Game glass (`game/02`) |
| Before and after | Before painting (new) and Chill glass (`chill/02`), as `compare: "chill"` |
| Try it | Code (Scenes chapter) and Night (Island, Control Center, Edit chapters), as `tour: "code"` and `island: "night"` |
| Useful every day | Focus glass (`focus/02`), as `control: "focus"` |
| Widgets teaser | Code glass (`code/02`) |
| Try on a wallpaper | Tiles from the gallery; the extra tile at node 125:1032 is an export |
| Four kinds of glass | Create ribbons (`create/01`), as `styles: "create"` |
| Set up in a minute | Focus ribbons (`focus/01`) thumbnail in step 3 |
| Pricing | Pricing backdrop (new export) |
| Closing band | Night glass band (new) |

## 6. Page by page

Node IDs are given as 1440 / 390. Components listed are the top-level ones; widgets are named by their component set.

### Home (section 238:18463): Home - 1440 122:37, Home - 390 127:1079

| Section | Node IDs | Components | Type | Tokens | Changed vs live |
|---|---|---|---|---|---|
| Hero | 122:38 / 127:1080 | Site nav, Island (Music), Launch signup, Site pill, Glass switcher, Dock button, Clock, Weather, Focus timer, Now playing (dock), App icons | Site/Hero (phone), Site/Lead, Site/Small, Text/Title, Text/Caption | accent/mark, accent/on-mark, glass/clear, rim/edge, fill/well, ink/*, line/divider, page/line | Glass sunrise wallpaper. Price line from `PRICE_LINE` ($9.99). |
| Seven moods. One key. | 123:185 / 127:1188 | Scene key, Scenes desk (component set 142:5808, 14 variants: Desktop and Phone x 7 Scenes), Site pill | Site/H2, Site/Lead, Site/Body, Text/Title | accent/mark, glass/clear, fill/well-strong, page/base | Island per Scene as in section 3. Game dock clock 21:27. Builder widgets on the Code desk use fieldnote data. |
| Before and after. | 144:4551 / 146:5973 | Windows 11 taskbar, Desktop icon, Island, CPU, Calendar - Today, Clock | Site/H2, Site/Lead, Text/Label | glass/clear, line/divider, page/base | Before painting export. |
| Try it. | 145:6265 / 146:6073 | Try it desk (component set 145:6264: Device Desktop and Phone x Chapter Scenes, Island, Control Center, Edit) | Site/H2, Site/Lead | page/base, ink/* | Control Center and Edit chapters: the Island shows paused music, not a date pill. Island caption: "the song you started, your focus timer, the app you just opened." |
| Useful every day. | 124:398 / 127:1307 | Island (stack), Control Center, Timer, Keep awake, Quick note | Site/H2, Site/H3, Site/Body | page/raised, page/line, glass/clear | Island card copy: "A pill at the top of the screen that changes shape for the moment: music, a timer, charging, an app opening, Do Not Disturb." The call pill is now "Discord, Launched". |
| 100+ widgets at launch, 200+ on the way. | 124:515 / 127:1384 | Segmented tabs, Site button, widgets (Claude Code usage, GitHub streak, Dev servers, GitHub CI, Clock, Weather, Now playing, Crypto watchlist, Calculator, Network speed, Battery health, Screen time, To-dos) | Site/H2, Site/Lead, Site/Small | fill/well, glass/clear | Headline unchanged (118 at launch, 211 total, so still true). |
| Try on a wallpaper. | 125:996 / 128:1523 | Site button, Site pill | Site/H2, Site/Lead, Text/Title, Text/Label | accent/mark, fill/well | Gallery includes Windows classics. |
| Four kinds of glass. | 144:4775 / 146:6158 | App icons, glass sample cards | Site/H2, Site/Lead, Site/Display S | glass/clear, prism, frost, solid; accent/glow | No change. |
| Light on your PC. | 125:1051 / 128:1563 | App icons, Logo fan | Site/H2, Site/H3, Site/Body | accent/text, fill/track, page/raised | No change. |
| Set up in a minute. | 144:4956 / 146:6317 | Launch button (pre-launch), App icons, Logo fan | Site/H2, Site/Display S, Text/* | accent/mark, accent/on-mark, chip/base, fill/track | Pre-launch CTA "Get the launch email" (section 4). |
| Pay once. Keep it. | 125:1128 / 128:1583 | Launch signup, Site pill | Site/H2, Site/Price (1440), Site/Display Hero (390) | accent/mark, glass/clear | $9.99 via `PRICE_LINE`. Pricing backdrop export. |
| Questions. | 125:1193 / 128:1632 | FAQ row | Site/H2, Site/Body | page/line | No change. |
| Be there on launch day. | 125:1239 / 128:1664 | Launch signup, Logo fan | Site/Display M (1440), Site/Display S (390), Site/Body | page/base, page/line | Night glass band. On 390 the card has 150 top padding so the glass ball shows. |

### Home - Hero states (section 138:1812)
- Hero - Edit mode - 1440 138:1813 and 390 138:2478: Edit tray over the hero, edit-mode dock with minus badges. Already live.
- Hero - Wallpaper picker - 1440 138:2244 and 390 138:2756: Wallpaper picker. Already live.

### Home - Hero wallpaper options (section 218:6404), reference only
Glass sunrise 218:6412 / 218:6487 (chosen), Prism light 218:6522 / 218:6597 and Ember dusk 218:6632 / 218:6707 (marked Not chosen). All three now use the pre-launch hero. Don't build the other two.

### Home - Scene desks (142:2938) and Try it chapters (145:4854)
These are the component sets used inside Home. Variants are named `Device=..., Scene=...` and `Device=..., Chapter=...`. The rebuilt Control Center and Edit chapter desks are 373:20353, 373:20524, 373:20761 and 373:20900.

### Widgets (section 238:25462)
Frames: Widgets - 1440 158:8, Widgets - 390 158:1315, Widgets - Detail - 1440 310:19780, Widgets - Detail - 390 310:20093.
- Header "Every widget." (229:7082 / 232:7199) on the Code glass backdrop, a sticky filter bar, and category tabs that scroll inside the bar. Desks per category from Builders (158:50 / 158:1349) to News, each on its own Scene wallpaper. Closing band 230:7228 / 232:7283.
- Components: Site nav, Island, Site pill (Coming soon pill: 10 px under the card, at least 24 px before the next card), Launch signup, and about 224 widget instances.
- Counts: "211 widgets in 19 categories ... 118 are ready on day one, the rest follow in free updates." Chips: 211 widgets, 118 at launch, 93 coming soon. Tabs: All 211, Builders 46, Everyday 92, Media 29, System 33, Trading 7, Social 4, and a News tab after Travel. Count line: "All 211 shown. More load as you scroll." Builders pill: "36 widgets, 9 at launch".
- Changed vs live (the catalog in `src/lib/widgetCatalog.ts` needs syncing with the Widgets page):
  - Cursor requests merges into Grok Build. Grok Build keeps the Cursor logo (`Logo/Cursor`) and stays Coming soon.
  - 8 new Coming soon AI widgets: Grok, DeepSeek, ChatGPT, Gemini, GitHub Copilot, Antigravity, Devin Desktop (formerly Windsurf), Mistral Vibe. Their logos are in Foundations Icons.
  - AI limits now covers Claude Code, Codex, Grok Build, GitHub Copilot and Gemini.
  - The News category and the 23 additions from 7 Dec.
  - All Builder sample data uses the made-up project Fieldnote: fieldnote-site, fieldnote-api, fieldnote-docs, fieldnote.app, Fieldnote team. Never Kaleo Dock.
  - Sticky note: "Pick up the prints before 10:00, Tomorrow".
- Builders launch set (9): Claude Code usage, Dev servers, Vercel deploys, Netlify deploys, Docker containers, GitHub streak, GitHub PRs, GitHub CI, GitHub stars. Everything else in Builders is Coming soon.
- Detail overlay: side panel at 1440 with a 32 px glass X in the preview's top-right corner (close with X, Esc or a click on the dimmed page; focus returns to the card). Bottom sheet at 390 with a grab handle and the same X. The preview is 252 tall with 60 top padding.
- The one sample-data line everywhere: "Sample numbers. Not affiliated with these companies."

### Wallpapers (section 238:25463)
Wallpapers - 1440 159:8, Wallpapers - 390 159:520, Focus pick - 1440 159:956, Focus pick - 390 159:1196.
- Header "Every wallpaper." (234:143 / 235:360), sets from Abstract (159:50 / 159:554), closing band 234:518 / 235:446. Components: Site nav, Island, Dock button, Site pill, Launch signup.
- Changed: the Windows classics set comes after Minimal (3 wallpapers). The page reads "58 wallpapers in 14 sets".

### Legal (section 238:25464)
Terms 164:9 / 164:669, Privacy 164:282 / 164:880, Refund policy 164:504 / 164:1053.
- Header (235:684 Terms), sections numbered 1., 2. and so on, closing band 235:693. Components: Site nav, Launch signup.
- Changed: at 1440 the content column runs from x 436 to x 1110, with the table of contents on the left. Body is Site/Body long 17/28. The "In plain words" card spans the full column. Support email support@kaleodock.com. Terms price wording: "launch price $6.99; $9.99 after the launch period".

## 7. Checks before calling the rebuild done
- Every page at 1440x900, 1920x1080 and 390: nothing clipped, crowded or misaligned. Respect prefers-reduced-motion and hold 60 fps on a mid laptop.
- No "12.99", no #FFFFFF, no em dashes or exclamation marks in copy, and never "Liquid Glass" or "iOS".
- No Island outside the five states, on any page or in capture mode.
- With `LAUNCHED = false` and no Loops URL, nothing broken shows. With the URL, every CTA leads to the form.
