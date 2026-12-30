# Kaleo Dock - decisions log (core chat, copy from the project docs, 2026-12-07)

The core planning chat owns this log. This is a copy for the Builder; where it disagrees with older docs in this repo, this wins.

- Platform: Windows 10/11 only for v1.
- Concept: Dock + Island + Scenes. Positioning: beautiful AND useful.
- Scenes: seven at launch. Focus (Alt+1), Game (Alt+2), Stream (Alt+3), Chill (Alt+4), Night (Alt+5), Code (Alt+6), Create (Alt+7). Alt+0 = your desktop.
- Widgets (2026-12-08, round 18): 224 in the Figma library, 121 at launch, 103 coming soon (Builders 55, Everyday 95, Social 5); the site reads every count from src/lib/widgetCatalog.ts. Round 18 added Paddle, Polar, Gumroad, Lemon Squeezy, Dodo Payments, Dub links, Resend, Gmail, WhatsApp, OpenCode, GLM (coming soon) and Screenshots, Commands (at launch, local); Downloads moved to at launch. Polar, Dub and GLM show monogram stand-ins until the owner supplies marks. Was (2026-12-07): 211, 118 at launch, 93 coming soon. Cursor was renamed Grok Build (30 Nov 2026); our Cursor requests and Grok Build widgets are merged into one coming-soon "Grok Build" (Cursor logo kept). New coming-soon AI widgets: Grok, DeepSeek, ChatGPT, Gemini, GitHub Copilot, Antigravity, Devin Desktop (formerly Windsurf), Mistral Vibe (formerly Le Chat). Sizes S, M, L only. Layout rules: docs/claude/widget-layout-rules.md.
- Builders launch set (9): Claude Code usage, Dev servers, Vercel deploys, Netlify deploys, Docker containers, GitHub streak, GitHub PRs, GitHub CI, GitHub stars. Brand names as integration labels only, no implied partnership.
- Island v1 states: now playing (incl. paused), timer/pomodoro (incl. Timer done), charging, app launched, Do Not Disturb. Nothing else in the Island anywhere. FPS, GPU temp, live timer and viewers are dock/desktop widgets.
- Sample data: Sat 5 Dec 2026, 21:27, New York. Builder sample data uses the made-up project Fieldnote (fieldnote-site, fieldnote-api, fieldnote-docs, fieldnote.app). Never Kaleo Dock in sample data. Neutral international names.
- Wallpapers: about 40 static wallpapers at launch plus "use my own". All original; no web photos, no copies of Microsoft wallpapers. Windows classics set is original artwork inspired by the look only.
- Price: $6.99 for the first 14 days after launch, then $9.99. One-time, lifetime, tax-inclusive, max 1 per purchase. 7-day free trial in the app. 14-day refund. No fake countdowns, no strike-through.
- License: 3 PCs per license. All future updates included.
- Support email: support@kaleodock.com.
- Legal pages: /terms, /privacy, /refund. Seller shown as "Kaleo Dock".
- Payments: Paddle (merchant of record). Live catalog: "Launch Price" $6.99 and "Regular Price" $9.99, one-time, max quantity 1. Verification submitted, awaiting Paddle's review.
- Launch: roughly 2 to 3 weeks out, date not fixed. No public date until the owner confirms.
- Pre-launch waitlist: Loops (NEXT_PUBLIC_LOOPS_FORM_URL). CTAs read "Get the launch email" until launch, behind one LAUNCHED flag in src/lib/launch.ts; prices from src/lib/pricing.ts. One email only, at launch.
- Counting visits (30 Dec, owner): Amplitude, EU, on the site only and through our own server (src/lib/count.ts, src/lib/countEvents.ts). No Amplitude script, no cookies, no storage, no IP. Never in the app: it has no telemetry.
- Headline: "Windows finally feels like yours." Fonts: Funnel Display + Funnel Sans; JetBrains Mono for code content inside widgets only.
- Glass: default "Clear"; options Prism, Frost, Solid. Never named "Liquid Glass" or "iOS".
- Hero wallpaper: Glass sunrise. Closing band: Glass sunrise world after dark (Night glass band).
- Figma file z9CWaJptH31WsgsGn3m8hi: pages Cover, Foundations, Widgets, Marketing site, Brand, Wallpapers, Archive. Design signed off 2026-12-07; the site is rebuilt from it (round 14), keeping the signup, LAUNCHED flag, pricing constant, Island rules and ?capture=1.
- Merges only on the owner's explicit "merge", after the core chat tests the preview on the owner's GPU.
