# Kaleo Dock - hero as a coded, interactive prototype (Builder chat)

## Why
Five Figma rounds (v1 to v5) couldn't show what sells the product: clean liquid glass refraction, motion and the live scene switch. Owner verdict on v5: glass not clean, icons not good enough, no animation, wallpapers weak. Decision: build the hero in code. It becomes the real landing page for kaleodock.com.

## Stack
- Next.js (App Router) + TypeScript + Tailwind, deployed on Vercel (preview URL first, the domain comes later).
- Motion: Framer Motion (or Motion One) for layout and spring animations.
- Glass: a real refraction effect in WebGL/canvas (displacement over the wallpaper behind the dock and Island, bright rim highlight, slight chromatic edge). Reference approach: open-source liquid-glass WebGL projects (check licences before copying any code; write our own if unclear). It must idle when nothing moves and fall back to CSS backdrop-filter blur on weak devices or with reduced motion.
- Fonts: Funnel Display (headings) + Funnel Sans (body/UI), self-hosted via next/font.

## Structure (from hero v5 concept A, see hero-v5.md and hero-v5-notes.md)
- The first screen IS a Windows desktop: full-bleed wallpaper, no website nav bar.
- Island at the top expands into the headline card: "Windows finally feels like yours.", one subline, "Buy Kaleo Dock - $6.99" (links to the Paddle checkout later; placeholder for now), "See the five scenes", hint "Press Alt + 1 to 5".
- Dock at the bottom doubles as nav: Start, Search, File Explorer, Settings, 4 real app icons, a site group (Scenes, Widgets, Pricing, FAQ), then 4 rich widgets (pomodoro ring, calendar block, weather, now playing with album art).
- One or two app windows, off-centre, draggable.
- Small sticky note with the friction line.

## Glass styles
- Default: "Clear" liquid glass - very clean, transparent, real refraction, bright thin rim, soft specular highlight. Never call it "Liquid Glass" or "iOS" in the UI or copy.
- Options in a small style toggle: Prism (scene-tinted rim), Frost, Solid dark.

## Motion (must have)
- Dock: macOS-style magnification on hover with a spring, tooltip labels, open-app dots.
- Island: idles as a pill showing the scene's live info, morphs smoothly (width/height spring) into the headline card on load, and back on scroll.
- Scenes: Alt+1 to 5 (and clicking scene keycaps) switch wallpaper (cross-fade around 500ms), glass tint, accent colour, widgets (staggered swap) and Island content.
- Widgets: live-ish data (ticking clock, pomodoro counting down, sparkline moving, waveform playing).
- Scroll: the desktop scales down and the dock stays pinned as the nav (from the v5 scroll frame).
- Respect prefers-reduced-motion.

## Assets
- Wallpapers: 5 new abstract wallpapers, one per scene, 3840x2160 (soft 3D glass shapes, light blooms, flowing gradients, in the spirit of Windows 11's default wallpapers but original). Until the Designer chat delivers them, build rich animated gradient placeholders per scene in code. Compress to AVIF/WebP.
- App icons: the owner supplies real PNG/SVG icons in /public/icons (chrome, vscode, spotify, discord, steam, obs, notion, figma). System glyphs use Kitset, the owner's icon set (round 35; see CLAUDE.md and assets/kitset).

## Quality bar
- 60fps on a mid laptop; Lighthouse performance 90+ on desktop.
- No #FFFFFF anywhere; no banned patterns from designer-brief.md.
- Check every scene in a real browser at 1440x900 and 1920x1080, then mobile (390): on mobile, show the dock and Island as a looping demo, since there's no hotkey.

## Deliverable
A Vercel preview URL with the interactive hero in all 5 scenes, plus the scroll transition into the next section. Stop for the owner's review.
