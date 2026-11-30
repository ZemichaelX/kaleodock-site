# kaleodock.com

Marketing site for Kaleo Dock. Next.js (App Router), TypeScript, Tailwind, Framer Motion.

```bash
npm install
npm run dev
```

## How the hero works

- `src/lib/glass/shader.ts` draws the wallpaper and every glass pane in one WebGL pass, so the glass refracts the real wallpaper (edge displacement, a small RGB split at the rim, light-side specular).
- `src/lib/glass/engine.ts` runs one render loop for the desktop canvas and the dock strip. Panes register a DOM element and the glass follows it while Framer Motion animates. Full rate while something moves, about 30fps while only the placeholder wallpaper drifts, no frames when idle with reduced motion, hidden tab or off screen. Slow frames, no WebGL or reduced motion switch to CSS `backdrop-filter` glass.
- `src/lib/scenes.ts` holds the five Scenes: palette, light direction, accent, dock apps, widgets, Island content and windows.

## Assets

Drop real files in and rebuild. Anything missing falls back to the coded placeholder.

- `public/wallpapers/<scene>.avif|webp|jpg|png` for `focus`, `game`, `stream`, `chill`, `night`. The shader samples them instead of the animated gradient, so the glass still refracts them.
- `public/icons/<app>.svg|png|webp` for `chrome`, `vscode`, `spotify`, `discord`, `steam`, `obs`, `notion`, `figma`.

The buy buttons are placeholders (`data-paddle-checkout="placeholder"`) until Paddle is wired up.
