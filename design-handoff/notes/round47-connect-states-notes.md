# Round 47 - widget updates from the app build

## Build status (268:27727)
- Description now: GitHub Actions results for a repo the user picks; S latest result, M build number, branch, duration and last 10 results, L each step. The local command wording and the JetBrains Mono note are gone (no card text used a command or mono).

## Netlify deploys (81:3429)
- State=Connect signs in with Netlify: plug icon. M and L say "Connect Netlify"; S says "Connect" with the plug, like GitHub's S. L: "Connect Netlify" / "Sign in once in your browser to see deploys for your site."
- Description: data comes from signing in with Netlify once in the browser.

## Crypto price 298:32116, Price alert 298:31636, Crypto watchlist 66:1701
- New State property: existing variants are State=Default; six State=Connect variants each (S, M, L, Clear, Light and Dark), rows at y 3592 and 4016. Kept for when the widgets come back.
- Connect header names the widget (Crypto price, Price alert, Crypto watchlist) with Kitset/coins; no coin logo before a key. L tile uses Kitset/coins 20.
- Connect copy: S/M "Add a free CoinGecko key to see prices." (alerts: "to watch prices", watchlist: "to see your coins"), L title "Add a CoinGecko key" + where to get it. "Add key" button (key icon) and a "Get a free key" link (external-link style from the Warm screen widget).
- Credit (round 48): "Source: CoinGecko", the shortest text form in CoinGecko's attribution guide. Text/Caption style, ink/secondary, one line, on every S/M/L connected variant (not Dock). S: last line of the card, under the footer/sparkline. M: right end of the footer row (Watchlist M: header row). L: bottom of the card. Watchlist S spacing back to 12.
- Variant frames grew to 4400; the Trading and Hero set sections grew to fit, and Music, Creative, Code and Money moved down below Hero set.

## Kitset/coins (new, Foundations 57:2, set 1148:57016)
- Two overlapping coins, Line only: 24 (1148:57007), 20 (1148:57011), 16 (1148:57015); stroke 1.5 / 1.5 / 1.25, round caps, bound to the Kitset stroke variable.
- Still to do: Solid, Duotone and Twotone versions, the Kitset library file, SVGs, mapping.json and the code handoff zip.

## Connect button colour rule
- Our accent everywhere: every Connect button is Button Kind=Primary on the accent token, so it takes the desk's accent (teal for crypto and GitHub streak, violet on the other Builders cards, lime on Streaming). No brand colours.
- Label contrast (14px SemiBold): teal 5.70 light / 10.62 dark, violet 5.64 / 11.32, lime 5.28 / 13.73. All pass 4.5:1.

## Round 49 - six widgets move to coming soon
- Crypto price, Price alert, Crypto watchlist, Viewer count, Stream schedule, Vercel deploys (80:1500): Coming soon and Header chip booleans (same pattern as Live users); a Coming soon chip in every S/M/L Default header (S hourglass only), the existing header extras bound to Header chip. Descriptions say "Coming soon." with the Header chip note. Not on Dock or Connect variants.
- Final totals: 225 designed, 109 at launch, 116 coming soon. Pills: Builders "45 widgets, 8 at launch", Trading "7 widgets, all coming soon", Streaming "10 widgets, 5 at launch". Tabs unchanged.
- Updated on Marketing: Widgets 1440/390, Detail 1440/390, the six detail frames (intro, stats pills, stat numbers), roadmap "116 widgets are marked Coming soon", changelog "109 widgets at launch". App page: the eight site frames (intro and pills).
- Coming soon on, Header chip off: desk instances on Trading, Money, Streaming and Builders (Vercel 158:390, 158:1586) at 1440 and 390, plus showcase instances on the Widgets page (Vercel 87:4145). Streaming and Trading showcase captions rewritten.

## Round 49b - hero, Live timer, credit
- Home hero: Crypto watchlist M replaced with Exchange rates M (Clear, Dark, component 289:30403) at 124:900 (1440) and 127:1560 (390). Hero set showcase on the Widgets page: 70:2145 (M) and 70:2287 (Dock, 289:30464) swapped the same way. The hero now shows only launch widgets.
- Source credit boolean on the three crypto sets (Crypto price Source credit#1159:0, Price alert #1159:39, Crypto watchlist #1159:78), default on, bound to every "Source: CoinGecko" text. Turned off on every Coming soon instance: Marketing 290:49811, 307:19155, 307:19199, 1100:29622, 414:61591, 307:19981, 307:20014, 1100:29666, and the 9 Trading showcase instances on the Widgets page.

## Round 50 - Live timer without Twitch (251:20102, all 32 S/M/L variants incl. Connect)
- Header: Kitset/broadcast Line 16 (1017:3810) + "Live timer" in every size, theme and state. S had no title: now icon + "Live timer"; S's Live chip is hidden (no room; the footer already says "Live since 20:03").
- Stream title line is now the OBS scene: "Scene: Gameplay" (M footer left, L under the timer; L gap under the timer 8).
- L stat tiles (FPS 60 / Bitrate 5.8 Mbps / Dropped 0.01%): height hugs content (pad 12, about 56 tall).
- Desk cards 252:16680 and 252:17160 follow (no overrides). Dock variant had no Twitch.
- No launch widget shows a Twitch logo or label. Twitch remains only in Viewer count, Stream schedule and Chat (coming soon) and as a pinned app in Start search (an app, not a widget).

## Round 51 - Live timer L fills
- L Default: a bitrate line for the last few minutes sits under the stat tiles: 310 x 56, 20 samples, area + line in the same accent fill and stroke as the Bitrate widget's chart. Order in the card: header, timer + "Scene: Gameplay", tiles, bitrate line, "Started 20:03. Longest stream 3h 12m", End stream. Chart nodes: 1163:54043 (Clear Light, variant 251:19723), 1163:54046 (Prism Light, 251:19778), 1163:54049 (Frost Light, 251:19827), 1163:54052 (Solid Light, 251:19876), 1163:54055 (Clear Dark, 251:19925), 1163:54058 (Prism Dark, 251:19974), 1163:54061 (Frost Dark, 251:20023), 1163:54064 (Solid Dark, 251:20072).
- L Connect: 40 px icon tile with Kitset/broadcast 20 (1017:3807) above "Set up OBS", cloned from GitHub's setup tile: 1163:54067 (Light, variant 1060:57123), 1163:54072 (Dark, variant 1060:57232).
