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
- `public/icons/<app>.svg` holds real app logos from [svgl](https://github.com/pheralb/svgl) (pure white swapped for the site's off-white). `<app>-on-dark.svg` is a light version of a single-colour logo for dark scenes. The logos are trademarks of their owners.

## Checkout

Buy buttons open Paddle's overlay checkout (Paddle.js, sandbox by default) and send buyers to `/thanks`. Copy `.env.example` to `.env.local` and fill in the client-side token and price ID; in Vercel, add the same variables and redeploy. Until both are set, the buttons scroll to Pricing and say checkout isn't connected yet.

Licensing (webhook, Ed25519 keys, email) is planned in `docs/licensing.md`.

## Pages

`/terms`, `/privacy` and `/refund` are drafts for the owner to review. Highlighted text marks decisions still to make. They're set to `noindex` until they're final.

## Live data

- Weather is fetched in the visitor's browser from [Open-Meteo](https://open-meteo.com/) for Addis Ababa (no key, no location prompt). Data by Open-Meteo.com, CC BY 4.0.
- Pomodoro, music and todos share state between the dock, the Island and the Widgets section (`src/lib/widgetState.ts`).
- System meters (CPU, memory, network, battery) show sample data, and the page says so.
