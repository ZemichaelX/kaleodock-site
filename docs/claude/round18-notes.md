# Round 18 notes (2026-12-08)

Figma only. File z9CWaJptH31WsgsGn3m8hi.

## Part 0, battery tiles
- Lens is a small pill around the number (56 x 22 in the full tile), liquid visible on both sides.
- Liquid gets lighter as it fills: layer opacity 100% 0.34, 82% 0.42, 64% 0.52, 22% 0.82, 8% 0.85.
- Every state has the lens, charging included.
- Drag frames carry a build note: the ghost trail is illustration only.
- New battery styles: Style=Liquid (default), Ring, Dots on Dock tile/Battery (120 variants). Ring and Dots never slosh.
- Threads mark is the Simple Icons glyph (CC0).

## Part 1, widget spacing
- Spec on Foundations, section "Widget spacing". Doc: docs/claude/widget-layout-rules.md.
- Audit: 3,606 variants, 3,590 failed before, 0 after. 13 new widgets: 240 variants, 0 failed.
- JetBrains Mono for code text in 14 widgets: approved (code content only).

## Part 2, detail view
- Marketing site > Widgets section: four 1440 frames (Medium 449:24557, Small 449:24826, Large 449:25083, Dark Frost 449:25380) and two 390 sheets (Medium 449:66557, Large 449:66730).
- Board "Widgets - Detail - Interactions" (452:25591): volume, timer, to-dos, play and pause, battery, plus a per-category table.

## Part 3, legibility
- Section "Hero legibility" (454:25591): rule, protection spec, the hero on six hard wallpapers, a before frame, and a tone map of all 61 wallpapers.
- Lowest measured text contrast on the six: 4.88:1.
- Dock Calendar tile weekday now uses ink/secondary (was the accent, 3.6:1 on bright glass).

## Part 4, taskbar parts
- Section "Dock - taskbar parts": Tray overflow, Hidden icons, Tray privacy, Privacy flyout, Tray language, Language flyout, Tray notifications, Toast, Notification list (466:27737 in context), Window previews, App menu, Dock app, Show desktop, Calendar flyout. Light and Dark each.
- Six screens at 1440 in context, plus the multi-monitor and full-screen diagram.
- Notifications come from the dock, never the Island (Island keeps its 5 v1 states).

## Part 5
- Section "Dock - placement, Smart moments, calendar": Dock vertical (Left, Right), Dock pill, four placement screens, Dock placement setting, Smart moments settings, Smart moment toast, Calendar connect (Choose, Paste, Checking, Connected, Error; Google, Outlook, iCloud), and the site section "More than a taskbar" at 1440.
- New widgets (Widgets page, "New widgets - round 18"): Paddle, Polar, Gumroad, Lemon Squeezy, Dodo Payments, Dub links, Resend, Gmail, WhatsApp, OpenCode, GLM (coming soon); Screenshots, Commands (at launch, local). Downloads moved to at launch.
- Polar, Dub and GLM use monogram stand-ins until the owner supplies marks.
- Counts on the site: 224 widgets, 121 at launch, 103 coming soon. Builders 55, Everyday 95, Social 5.

## Dock tiles (round 17)
- Battery (liquid in Glass Clear, accent above 30%, amber 30 to 15, red under 15, lens on the number, slosh on drag: stiffness 260, damping 14, max tilt 18 degrees), Wi-Fi, Sound, Clock. Motion rows in the motion spec (392:21289). Battery, Wi-Fi and Sound collapse to icon-only first; Clock never drops.
- Footer: "@kaleodock" in Funnel Display Regular 20, one row of mono icons (X, Instagram, Threads, TikTok, YouTube) each linking to its profile.
