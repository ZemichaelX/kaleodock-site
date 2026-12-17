# Kaleo Dock site - instructions for Claude

This repo is the marketing site for Kaleo Dock, a paid Windows 10/11 app that replaces the taskbar with a dock, a morphing Island and seven Scenes (Focus, Game, Stream, Chill, Night, Code, Create). Price: "$6.99 launch price. One payment." (one constant, PRICE_LINE; never mention a later price), one-time, lifetime (all future updates, up to 3 PCs), 14-day refund, 7-day free trial (every feature, no card needed). Checkout: Paddle.

## Read before you start
- docs/hero-code-prototype.md - the current task: the interactive hero, in code.
- docs/hero-v5.md and docs/hero-v5-notes.md - the layout to build (concept A, "the site is the desktop").
- docs/hero-v3-notes.md - how the glass material was built in Figma, plus a CSS translation hint.
- docs/decisions.md - product facts and decisions. Don't invent other facts.
- docs/designer-brief.md - quality bar, banned patterns, copy rules.
- docs/design-research.md - competitor notes on lumabar.xyz.
Figma file (reference only): https://www.figma.com/design/z9CWaJptH31WsgsGn3m8hi (page "Hero v5").

## Rules
- Stack: Next.js (App Router), TypeScript, Tailwind, Framer Motion. Deploy previews on Vercel.
- Fonts: Funnel Display (headings) + Funnel Sans (body/UI) via next/font. No Inter, Plus Jakarta Sans, Space Grotesk, Onest, Geist or Instrument Sans.
- Never use pure white #FFFFFF. Use off-whites.
- Default glass style is a clean, clear liquid glass with real refraction. Never call it "Liquid Glass" or "iOS" in UI or copy.
- No fake testimonials, ratings, user counts or press logos. Only claim what's true at launch.
- Copy: short, specific, human. No "unlock", "elevate", "seamless", "supercharge", no exclamation marks, no em dashes.
- Respect prefers-reduced-motion. Keep it at 60fps on a mid laptop.
- Assets: wallpapers go in public/wallpapers/, real app icons in public/icons/ (the owner supplies them).
- Icons: Kitset, the owner's icon set (assets/kitset: the SVGs, mapping.json, README). Import each icon from its own module, e.g. `import { KitAdd16 } from "@/components/icons/kitset/KitAdd16"` (one module per icon and box) (no barrel: it would put every icon on every page); scripts/kitset/build.mjs generates the modules from the SVGs (run it after any re-copy). Follow mapping.json: Line by default, Solid only for media controls, Twotone only for live levels (Wi-Fi, volume; always in ink, the light layer at 50%). Icons are currentColor with color: var(--kd-icon-color). Strokes stay strokes: 1.25 at 16, 1.5 at 20 and 24, with the drawing per box, never scaled. Third-party brand logos and Windows' own logo in the Start button stay as they are. No Fluent UI icons.
- Before calling work done, check every scene in a browser at 1440x900 and 1920x1080, then 390 wide, and fix anything clipped, crowded or misaligned.
