# Kaleo Dock - decisions log

- Name: Kaleo Dock (from kaleidoscope). Domain: the site is live at https://kaleodock.com (www.kaleodock.com redirects to it, 2026-12-05). Absolute URLs, metadata, OG tags, the sitemap and canonical links use https://kaleodock.com.
- Platform: Windows 10/11 only for v1.
- Concept: Dock + Island + Scenes; Theme Studio and setup codes later.
- Price: $6.99 one-time launch price, lifetime, 14-day refund. Tax-inclusive. One license per purchase.
- 2026-12-02: a regular price applies after the launch price. It is never struck through (it has not been charged) and there are no countdown timers. Both prices live in src/lib/pricing.ts (LAUNCH_PRICE, REGULAR_PRICE).
- 2026-12-07 (round 13, owner): the regular price is $9.99. The price reads "$6.99 for the first 14 days after launch, then $9.99" everywhere, from one constant (PRICE_LINE in src/lib/pricing.ts). No strike-through, no countdown.
- 2026-12-06 (round 13, owner): until launch, the main call to action is the launch email. Every Buy and Download trial button reads "Get the launch email"; the hero, Pricing and the footer show the signup form (src/components/LaunchSignup.tsx), which posts to Loops (NEXT_PUBLIC_LOOPS_FORM_URL; email, userGroup=waitlist, source). One flag, LAUNCHED in src/lib/launch.ts, flips everything back at launch. No analytics or tracking scripts.
- 2026-12-06 (round 13, owner): the Island at launch (v1) shows only now playing, the timer/pomodoro (with Timer done), charging, the "app launched" toast and Do Not Disturb (Focus's "Notifications held", Night's "Quiet until 07:00", Stream's "Do Not Disturb on, alerts held"). FPS, GPU temperature, the live timer and viewer count are dock widgets, not Island moments. Per Scene: Desktop, Game, Chill and Code play music; Focus and Create run the focus timer; Stream and Night hold alerts.
- 2026-11-30: 7-day free trial, handled inside the app: every feature for 7 days from first install, then Buy or Activate. Replaces "no trial".
- License: one license covers 3 PCs. Lifetime includes all future updates, major versions too.
- 2026-12-05 (round 11, owner): support@kaleodock.com is the single contact address, everywhere (footer, FAQ, legal pages, /thanks, mailto links, metadata). It replaces hello@kaleodock.com.
- 2026-12-05 (round 11, owner): socials, all @kaleodock: Instagram (https://instagram.com/kaleodock), Threads (https://threads.net/@kaleodock), X (https://x.com/kaleodock) and TikTok (https://tiktok.com/@kaleodock), in that order. The footer lists them from one list in the code (src/lib/socials.ts).
- 2026-12-08 (round 16, owner): YouTube confirmed, https://www.youtube.com/@kaleodock. It joins the same list in src/lib/socials.ts (footer and structured data).
- Seller: Zemichael Muluken Belay (individual, Addis Ababa, Ethiopia). Paddle is Merchant of Record. Governing law: Ethiopia.
- 2026-12-01: on the site and in legal pages the seller is named "Kaleo Dock". No personal name or city anywhere public. Governing law stays Ethiopia.
- Planned (not built yet): setup codes. The site's "Build your dock" playground makes a short code for a dock setup; the Windows app will import the same code. Until the app ships it, the site says "coming to the app".
- License key emails are sent with Resend. The license check sends only the license key and an anonymous device ID.
- Records: Paddle keeps transaction records; we keep license records while the license is active.
- Refunds after 14 days: case by case, at our discretion.
- Payments: Paddle (live + sandbox). Sandbox product "Kaleo Dock", price $6.99 one-time.
- Paddle verification needs the landing page plus terms, privacy and refund pages on the real domain.
- Launch target: 1 to 2 weeks from 2026-11-29.
- Promises we can make: no account, no telemetry, under 1% CPU idle, steps aside in fullscreen games, never modifies Windows (close it and the taskbar is back), installs in 30 seconds.
- Widgets: don't claim a number in the hero. Widgets section (2026-12-02, owner): "100+ widgets at launch, 200+ on the way", from WIDGETS_AT_LAUNCH and WIDGETS_PLANNED in src/lib/widgetCatalog.ts. The catalogue in that file (launch: true or false per widget) NEEDS THE OWNER'S SIGN-OFF BEFORE LAUNCH.
- 2026-12-02 (round 6): Builders category, first on /widgets. Real service names and logos (svgl set, MIT) with the small print "Not affiliated with these companies." At launch: GitHub (streak, PRs, CI, stars), Vercel and Netlify deploys, Dev servers (local ports), Docker containers, Claude Code usage. Everything else in Builders is Coming soon. Catalogue totals are computed from the data (167 widgets, 112 at launch after round 6; see round 7 below). Only the six playground widgets get "Add to dock"; the rest say "In the app at launch".
- Headline: "Windows finally feels like yours."
- Fonts: Funnel Display + Funnel Sans.
- Default glass: clean clear liquid glass. Other styles: Prism, Frost, Solid dark.

- 2026-12-02: the site's weather widgets default to New York (40.71, -74.01), shown in °F with a °C toggle. No Ethiopia references in visible copy except the governing-law line in the terms.
- 2026-12-02: seven Scenes at launch, Alt + 1 to Alt + 7: Focus, Game, Stream, Chill, Night, Code, Create. Alt + 0 returns to your desktop. Copy reads the number from SCENE_COUNT in src/lib/scenes.ts.

- 2026-12-03 (round 7, owner): positioning is "beautiful and useful". The site shows the useful side too: quick settings and everyday tools, not just looks. Hero sub names them ("Quick settings, a timer, notes and clipboard history sit one click away").
- 2026-12-03: Control Center in the app: a glass panel that opens from the dock with Wi-Fi, Bluetooth, airplane mode, volume with output switch (Speakers / Headphones), mic mute, brightness, Do Not Disturb, night light and battery saver. The dock icon reflects the state. Site copy: "Your quick settings, one click from the dock."
- 2026-12-03: widget catalogue additions. Utilities, all at launch: stopwatch, timer, screen time (tracked on your PC only, never sent anywhere), keep awake, clipboard history, colour picker, quick note, to-dos, calculator, unit converter, disk space, network speed, battery health, headphone battery. Trading: crypto price, crypto watchlist, price alert at launch; forex pairs, stock ticker, market hours, MT5 positions Coming soon. Social: YouTube channel counter at launch; X, Instagram, TikTok followers Coming soon. Other Coming soon: sports scores, countdown to event. Real brand logos (svgl) with "Not affiliated with these companies." Existing widgets moved instead of listed twice (Stopwatch, Timer, Clipboard history, Disk space, Network speed, Colour picker, Screen time, Quick note, Calculator, Unit converter and To-dos now sit in Utilities; Money's Crypto became Crypto price, at launch; Money's Stocks became Stock ticker, Coming soon). Totals after round 7: 181 widgets in 19 categories, 118 at launch.
- 2026-12-03: wallpapers. Built-in gallery by category (Abstract, Glass, Nature, Cities, Space, Minimal, plus one per Scene). You can use your own folder of images or a video. Live wallpapers are coming soon. The site shows only our own painted or generated wallpapers, never web photos; the owner's files go in public/wallpapers/<category>/ and replace the placeholders.

- 2026-12-03 (round 8, owner): every section sells Kaleo Dock itself (wallpapers, dock, Island, widgets, glass, smoothness), never other apps' windows. Showcase, before/after and the tour show no app windows.
- 2026-12-03: wallpaper picks are per Scene. The dock's wallpaper picker and the Wallpapers section share one choice; each Scene remembers its own pick, and "Use the Scene's wallpaper" resets that Scene only. Picks persist in localStorage. The list lives in src/lib/wallpapers.ts. Cities "Harbour at night" and "Rain at night" are hidden until the owner replaces them.
- 2026-12-03: widget groups for filtering on the home wall and /widgets: Builders (Builders, Code), Everyday (Utilities, Time, Weather, Calendar, Productivity, Health, Home, Money, Travel, News), Media (Music, Streaming, Creative), System (System, Gaming), Trading, Social. Search matches name, category, group, brand and keyword tags in src/lib/widgetCatalog.ts. The tags, one-line descriptions and "What it needs" text NEED THE OWNER'S SIGN-OFF.
- 2026-12-03: Edit mode never moves the dock. The add tray is a separate panel 12px above it; the order saves to localStorage on Done.

- 2026-12-03 (round 9, owner): the dock belongs to the hero desktop only. It stays inside the hero frame and scrolls away with it; past the hero nothing fixed covers section content except the top nav.
- 2026-12-03: the mountain wallpaper is the hero default only. While no Scene is on, each section shows its own Scene wallpaper (src/lib/sectionWalls.ts): Island Night, Control Center Focus, before/after Chill, tour Code, glass styles Create. Once a Scene is on, every section follows it.
- 2026-12-03: every wallpaper carries a tone (light or dark) measured behind the dock and the Island (scripts/wallpaper-tone.mjs writes src/lib/wallpaperTones.json). The dock and Island switch ink and tint from it so text passes WCAG AA. Re-run the script after adding owner wallpapers.
- 2026-12-03: social links come from one list, src/lib/socials.ts. Only Instagram @kaleodock is live.
