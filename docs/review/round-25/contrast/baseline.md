# Contrast baseline, round 25

What the new contrast and overflow check (scripts/contrast, see its README) finds on round-25-docs as it is now (47deb0a), before the tone rebuild. For the tone agent and the lead: every row is a real frame, with a crop. The check is the same one CI runs on every PR (.github/workflows/site-checks.yml).

## What ran

Locally, on a shared 4-core box, against `next start` of this branch (`npx next build`), CPU 4x slower, cache off, WebGL glass on SwiftShader.

| Job | Size | Setups |
|---|---|---|
| hero | 1440x900 | dark launched, dark pre-launch, light launched, light pre-launch |
| hero | 390x844 | dark launched, dark pre-launch, light launched, light pre-launch |
| page | 1440x900 | dark launched, dark pre-launch, light launched, light pre-launch |
| page | 1536x816 | light launched, light pre-launch |
| page | 1920x1080 | light launched, light pre-launch |
| page | 390x844 | dark launched, dark pre-launch, light launched, light pre-launch |
| scenes (CSS glass) | 1440x900 | dark pre-launch, light pre-launch |
| scenes (CSS glass) | 390x844 | dark pre-launch, light pre-launch |
| scenes | 1440x900 | dark launched, dark pre-launch, light launched, light pre-launch |
| scenes | 390x844 | dark launched, dark pre-launch, light launched, light pre-launch |

- page jobs at 1440x900: 17 routes (/, /changelog, /docs, /docs/bring-back-the-taskbar, /docs/install, /docs/keyboard-shortcuts, /docs/license-key, /docs/move-to-a-new-pc, /docs/privacy, /docs/scenes, /privacy, /refund, /roadmap, /terms, /thanks, /wallpapers, /widgets)
- page jobs at 390x844: 17 routes (/, /changelog, /docs, /docs/bring-back-the-taskbar, /docs/install, /docs/keyboard-shortcuts, /docs/license-key, /docs/move-to-a-new-pc, /docs/privacy, /docs/scenes, /privacy, /refund, /roadmap, /terms, /thanks, /wallpapers, /widgets)
- page jobs at 1536x816: 3 routes (/, /docs/install, /widgets)
- page jobs at 1920x1080: 3 routes (/, /docs/install, /widgets)

Not in this baseline (CI runs them): page jobs at 1536x816 and 1920x1080 beyond the sample above (/, /widgets and /docs/install, Light), and the Scene switches, picks, Edit overlay and menus at those two sizes. Page jobs ran with `--quick` (one settled frame per scroll step instead of two, at most 12 first-paint frames); the Scene, pick, Edit and menu jobs ran in full (a frame every 50 ms of page time for 800 ms). On a 4x-throttled page a frame can take longer than 50 ms; then every page frame is a sample.

Sideways scroll at 390: none on any route, in either theme or launch state. /thanks at 390 (the lead's 13 px report) does not overflow on this branch: scrollWidth is 390 with and without `?checkout=1` and with a `txn`, and no element reaches past the right edge. The check itself was verified with a 403 px wide element injected into /thanks (it fails, names the element, 13 px over).

How to read it: a row is one element, at its worst frame. `@NN%` after an ink is its alpha with the opacity chain (a fade in progress, or a translucent ink). Most failures cluster in six patterns: (1) Scene switch frames where the ink flips a frame or more after the wallpaper (the dock's glass-style tray, the Scene keys, the hero card: dark ink on the new dark wallpaper, or the reverse), much worse on the CSS glass path; (2) the nav over dark sections and the dark footer on light pages (nav links, the Kaleo Dock wordmark, the 14-day refund note, the menu and back-to-top icons); (3) /widgets catalogue faces whose light ink sits on a light card (wf-label, wf-code, wf-title); (4) first-paint frames on /widgets and /wallpapers where the nav ink is dark before the page's dark hero is known; (5) the phone menu's first open frame (dark links before the sheet's glass is painted); (6) hero desktop labels and dock chips over light wallpaper patches.

## Tone lint today

`node scripts/lint/tone-lint.mjs --report`: 470 problems in 36 files (202 kd-tone/no-js-ink, 110 kd-tone/no-raw-ink, 88 kd-tone/css-raw-ink, 70 kd-tone/css-ink-var). CI runs it in report mode until the rebuild lands. The ten biggest files:

| Problems | File |
|---:|---|
| 158 | src/app/globals.css |
| 120 | src/components/hero/apps.tsx |
| 57 | src/components/hero/apps2.tsx |
| 25 | src/components/hero/windows.tsx |
| 12 | src/components/sections/showcase/deskKit.tsx |
| 11 | src/components/widgets/frame/faces/home.tsx |
| 9 | src/lib/inkTokens.ts |
| 7 | src/components/widgets/frame/faces/kit-b.tsx |
| 6 | src/components/PageShell.tsx |
| 6 | src/components/sections/teaser/tone.ts |

## Totals

168 jobs, 6700 frames, 319885 text and icon measurements. **9099 failing measurements** (2295 element and state pairs), **0 sideways-scroll failures**.

Not measured (summed over frames): 803892 hidden, 191742 faded below 10% opacity, 1290468 outside the viewport or clipped, 26636 covered by another element, 2460 with no ink on screen.

## Failing elements by route

Unique element and state pairs that fall below their ratio at least once (all sizes).

| Route | pre-launch light | pre-launch dark | launched light | launched dark | Worst |
|---|---:|---:|---:|---:|---:|
| / | 398 | 408 | 193 | 226 | 1.00 |
| /changelog | 0 | 0 | 0 | 0 | - |
| /docs | 1 | 1 | 1 | 1 | 1.45 |
| /docs/bring-back-the-taskbar | 2 | 2 | 2 | 2 | 1.45 |
| /docs/install | 3 | 1 | 3 | 1 | 1.40 |
| /docs/keyboard-shortcuts | 1 | 1 | 1 | 1 | 1.45 |
| /docs/license-key | 1 | 1 | 1 | 1 | 1.45 |
| /docs/move-to-a-new-pc | 1 | 1 | 1 | 1 | 1.45 |
| /docs/privacy | 2 | 2 | 2 | 2 | 1.45 |
| /docs/scenes | 1 | 1 | 1 | 1 | 1.45 |
| /privacy | 4 | 4 | 4 | 4 | 1.13 |
| /refund | 3 | 3 | 2 | 3 | 1.13 |
| /roadmap | 2 | 2 | 2 | 2 | 1.35 |
| /terms | 4 | 4 | 4 | 4 | 1.13 |
| /thanks | 0 | 0 | 0 | 0 | - |
| /wallpapers | 9 | 19 | 10 | 22 | 1.13 |
| /widgets | 298 | 153 | 308 | 156 | 1.01 |

## Failing elements by state

| State | Element and state pairs | Worst | Routes |
|---|---:|---:|---|
| scroll | 1243 | 1.03 | /, /docs, /docs/bring-back-the-taskbar, /docs/install, /docs/keyboard-shortcuts, /docs/license-key, ... |
| scene switches | 679 | 1.00 | / |
| edit overlay | 128 | 1.35 | / |
| first paint | 83 | 1.01 | /, /wallpapers, /widgets |
| wallpaper picks | 64 | 1.09 | / |
| phone menu | 57 | 1.07 | /, /wallpapers, /widgets |
| wallpaper picker | 37 | 1.09 | / |
| calendar flyout | 4 | 4.38 | / |

## Worst 50 elements

Each element once, at its worst frame. Ratio is ink against the 10th percentile worst background pixel within 3 px of its glyphs. '(px n)' marks a frame where the glyph pixels read at n:1 although the computed ink does not (a paint that lags the style, usually mid-load): check the crop.

| # | Ratio | Needs | Element | Text | Page | Worst at | State, frame | Ink on bg | Fails in |
|---:|---:|---:|---|---|---|---|---|---|---|
| 1 | 1.00 | 4.5 | `div > div.glass.tray > button.t-title > span` (14px 600) | Prism | / | 390x844 light pre-launch | scene Night to Code @50ms, frame 91, t=47652ms ([crop](crops/scenes-390x844-light-prelaunch--f90--div-div-glass-tray-button-t-title-span-Prism.png)) | #16181B on #0A133F | 45 states, 8 setups |
| 2 | 1.00 | 4.5 | `div.hk-keys.hk14 > div[aria-label="Scenes"] > button.hc-seg-key.t-title > span.-mt-1` (14px 600) | 6 | / (CSS glass) | 1440x900 dark pre-launch | scene Night to Code @0ms, frame 90, t=29434ms ([crop](crops/scenes-nogl-1440x900-dark-prelaunch--f90--div-hk-keys-hk14-div-aria-label-Scenes-button-hc-seg-key-t-title-span-mt-1-6.png)) | #16181B on #0B143F | 28 states, 4 setups |
| 3 | 1.00 | 4.5 | `div.hero-card-wrap.hero-intro > div.glass.hi-card > form.ls.hi-signup > p.ls-price.border-t` (14px) | $6.99 launch price. Goes up to $9.99 later. | / (CSS glass) | 390x844 light pre-launch | scene Chill to Night @50ms, frame 73, t=22479ms ([crop](crops/scenes-nogl-390x844-light-prelaunch--f73--div-hero-card-wrap-hero-intro-div-glass-hi-card-form-ls-hi-signup-p-ls-price-border-t-6-99.png)) | #2A2E33 on #242E42 | 17 states, 4 setups |
| 4 | 1.01 | 4.5 | `header.topnav-wrap > nav.topnav.is-over-page > div.nav-links > a.t-nav` (14px) | FAQ | /widgets | 1920x1080 light pre-launch | first paint @frame0, frame 0, t=1522ms ([crop](crops/page-widgets-1920x1080-light-prelaunch--f0--header-topnav-wrap-nav-topnav-is-over-page-div-nav-links-a-t-nav-FAQ.png)) | #1B1F1D on #121946 | 15 states, 8 setups |
| 5 | 1.01 | 4.5 | `header.topnav-wrap > nav.topnav.is-over-page > div.nav-links > a.t-nav` (14px) | Docs | /widgets | 1440x900 light pre-launch | first paint @frame0, frame 0, t=4612ms ([crop](crops/page-widgets-1440x900-light-prelaunch--f0--header-topnav-wrap-nav-topnav-is-over-page-div-nav-links-a-t-nav-Docs.png)) | #1B1F1D on #111945 | 15 states, 8 setups |
| 6 | 1.03 | 4.5 | `header.topnav-wrap > nav.topnav.is-over-page > div.nav-links > a.t-nav` (14px) | Pricing | /widgets | 1920x1080 light pre-launch | first paint @frame0, frame 0, t=1522ms ([crop](crops/page-widgets-1920x1080-light-prelaunch--f0--header-topnav-wrap-nav-topnav-is-over-page-div-nav-links-a-t-nav-Pricing.png)) | #1B1F1D on #0F1741 | 15 states, 8 setups |
| 7 | 1.03 | 4.5 | `div > div.glass.tray > button.t-title > span` (14px 600) | Frost | / | 390x844 light pre-launch | scene Night to Code @50ms, frame 91, t=47652ms ([crop](crops/scenes-390x844-light-prelaunch--f90--div-div-glass-tray-button-t-title-span-Frost.png)) | #16181B on #0D1546 | 45 states, 8 setups |
| 8 | 1.03 | 4.5 | `div > span > span > span.t-caption` (11px) | now | / | 390x844 dark pre-launch | scroll y=0 @settled, frame 12, t=12379ms ([crop](crops/page-390x844-dark-prelaunch--f12--div-span-span-span-t-caption-now.png)) | #2A2E33 on #2F2F39 | 3 states, 3 setups |
| 9 | 1.04 | 4.5 | `div > span > span > span.t-caption` (11px) | Slack | / | 390x844 dark pre-launch | scroll y=0 @settled, frame 12, t=12379ms ([crop](crops/page-390x844-dark-prelaunch--f12--div-span-span-span-t-caption-Slack.png)) | #2A2E33 on #273044 | 3 states, 2 setups |
| 10 | 1.04 | 4.5 | `span.wf-body > span.wf-well > span.wf-row > span.wf-code-m.wf-text` (12px) | Duration 46s | /widgets | 1536x816 light pre-launch | scroll y=13720 @settled, frame 36, t=14746ms, y=13720 ([crop](crops/page-widgets-1536x816-light-prelaunch--f36--span-wf-body-span-wf-well-span-wf-row-span-wf-code-m-wf-text-Duration-46s.png)) | #F4F1EA on #F8F6F1 | 2 states, 2 setups |
| 11 | 1.05 | 4.5 | `p#_R_1aba8jautb_-msg` (12.5px) | One email when it’s out, with the $6.99 launch price. No spa | / (CSS glass) | 390x844 dark pre-launch | scene Focus to Game @0ms, frame 18, t=10389ms ([crop](crops/scenes-nogl-390x844-dark-prelaunch--f18--p-R-1aba8jautb-msg-One-email-when-it-s-out-with-the-6-99-launch-price-No-spa.png)) | #16181B @78% on #2A1919 | 21 states, 4 setups |
| 12 | 1.05 | 4.5 | `button.wpg-card > span.wf > span.wf-head > span.wf-head-title.wf-label` (12px) | Word of the day | /widgets | 1920x1080 light pre-launch | scroll y=17496 @settled, frame 37, t=14907ms, y=17496 ([crop](crops/page-widgets-1920x1080-light-prelaunch--f37--button-wpg-card-span-wf-span-wf-head-span-wf-head-title-wf-label-Word-of-the-day.png)) | #E2DED6 on #E5E3DF | 8 states, 8 setups |
| 13 | 1.05 | 4.5 | `div.hero-card-wrap.hero-intro > div.glass.hi-card > form.ls.hi-signup > label.ls-label` (13.5px 600) | Get the launch email | / (CSS glass) | 390x844 dark pre-launch | scene Focus to Game @0ms, frame 18, t=10389ms ([crop](crops/scenes-nogl-390x844-dark-prelaunch--f18--div-hero-card-wrap-hero-intro-div-glass-hi-card-form-ls-hi-signup-label-ls-label-Get-the-l.png)) | #16181B on #271919 | 17 states, 4 setups |
| 14 | 1.05 | 4.5 | `button.wpg-card > span.wf > span.wf-head > span.wf-head-title.wf-label` (12px) | On this day | /widgets | 1920x1080 light pre-launch | scroll y=17496 @settled, frame 37, t=14907ms, y=17496 ([crop](crops/page-widgets-1920x1080-light-prelaunch--f37--button-wpg-card-span-wf-span-wf-head-span-wf-head-title-wf-label-On-this-day.png)) | #E2DED6 on #E5E3DF | 2 states, 2 setups |
| 15 | 1.05 | 4.5 | `button.wpg-card > span.wf > span.wf-head > span.wf-head-title.wf-label` (12px) | Notifications | /widgets | 1920x1080 light pre-launch | scroll y=17496 @settled, frame 37, t=14907ms, y=17496 ([crop](crops/page-widgets-1920x1080-light-prelaunch--f37--button-wpg-card-span-wf-span-wf-head-span-wf-head-title-wf-label-Notifications.png)) | #E2DED6 on #E5E3DF | 2 states, 2 setups |
| 16 | 1.06 | 4.5 | `span.wf > span.wf-body > span.wf-row > span.wf-title.wf-text` (14px 600) | 33m | /widgets | 390x844 light pre-launch | scroll y=36432 @settled, frame 75, t=30558ms, y=36432 ([crop](crops/page-widgets-390x844-light-prelaunch--f75--span-wf-span-wf-body-span-wf-row-span-wf-title-wf-text-33m.png)) | #E2DED6 on #E6E5E1 | 4 states, 4 setups |
| 17 | 1.07 | 4.5 | `div.hero-card-wrap.hero-intro > ul[aria-label="In short"] > li.site-pill.t-label > span` (12px) | One payment | / (CSS glass) | 390x844 dark pre-launch | scene Focus to Game @0ms, frame 18, t=10389ms ([crop](crops/scenes-nogl-390x844-dark-prelaunch--f18--div-hero-card-wrap-hero-intro-ul-aria-label-In-short-li-site-pill-t-label-span-One-payment.png)) | #16181B on #2D1919 | 11 states, 4 setups |
| 18 | 1.07 | 4.5 | `header.topnav-wrap > div.menu-sheet > div.menu-more > a.t-nav` (14px) | Changelog | /widgets | 390x844 light pre-launch | phone menu open @0ms, frame 85, t=35830ms ([crop](crops/page-widgets-390x844-light-prelaunch--f85--header-topnav-wrap-div-menu-sheet-div-menu-more-a-t-nav-Changelog.png)) | #1B2220 @82% on #202447 | 4 states, 4 setups |
| 19 | 1.08 | 4.5 | `div > div.glass.tray > button.t-title > span` (14px 600) | Solid | / | 390x844 dark launched | scene Focus to Game @settled, frame 35, t=25283ms ([crop](crops/scenes-390x844-dark-launched--f18--div-div-glass-tray-button-t-title-span-Solid.png)) | #F4F1EA on #FCE6C7 | 44 states, 8 setups |
| 20 | 1.09 | 4.5 | `div.hero-col > div.hero-card-wrap.hero-intro > ul[aria-label="In short"] > li.site-pill.t-label` (12px) | Windows 10 and 11 | / (CSS glass) | 390x844 dark pre-launch | scene Focus to Game @0ms, frame 18, t=10389ms ([crop](crops/scenes-nogl-390x844-dark-prelaunch--f18--div-hero-col-div-hero-card-wrap-hero-intro-ul-aria-label-In-short-li-site-pill-t-label-Win.png)) | #16181B on #341818 | 17 states, 6 setups |
| 21 | 1.09 | 4.5 | `header.topnav-wrap > div.menu-sheet > div.menu-more > a.t-nav` (14px) | Roadmap | /widgets | 390x844 light launched | phone menu open @0ms, frame 85, t=35245ms ([crop](crops/page-widgets-390x844-light-launched--f85--header-topnav-wrap-div-menu-sheet-div-menu-more-a-t-nav-Roadmap.png)) | #1B2220 @82% on #1F264C | 4 states, 4 setups |
| 22 | 1.09 | 4.5 | `div#_R_tjta8jautb_ > div > a.wpk-all` (12.5px 600) | See all wallpapers | / | 390x844 light pre-launch | wallpaper picker open @0ms, frame 0, t=11151ms, y=462 ([crop](crops/hero-390x844-light-prelaunch--f0--div-R-tjta8jautb-div-a-wpk-all-See-all-wallpapers.png)) | #2A2E33 on #582320 | 8 states, 5 setups |
| 23 | 1.09 | 4.5 | `nav.topnav > a[aria-label="Kaleo Dock home"] > span > span.fan-word` (18px 600) | Kaleo Dock | / (CSS glass) | 390x844 dark pre-launch | scene Focus to Game @0ms, frame 18, t=10389ms ([crop](crops/scenes-nogl-390x844-dark-prelaunch--f18--nav-topnav-a-aria-label-Kaleo-Dock-home-span-span-fan-word-Kaleo-Dock.png)) | #101217 on #221919 | 14 states, 4 setups |
| 24 | 1.10 | 4.5 | `div.experience > header.topnav-wrap > div.menu-sheet > button.menu-link` (18px 600) | Get the launch email | /widgets | 390x844 light pre-launch | phone menu open @0ms, frame 85, t=35830ms ([crop](crops/page-widgets-390x844-light-prelaunch--f85--div-experience-header-topnav-wrap-div-menu-sheet-button-menu-link-Get-the-launch-email.png)) | #1B2220 on #1E254B | 2 states, 2 setups |
| 25 | 1.10 | 4.5 | `div.hero-col > div.hero-card-wrap.hero-intro > ul[aria-label="In short"] > li.site-pill.t-label` (12px) | 14-day refund | / (CSS glass) | 390x844 light pre-launch | scene Focus to Game @50ms, frame 19, t=10786ms ([crop](crops/scenes-nogl-390x844-light-prelaunch--f19--div-hero-col-div-hero-card-wrap-hero-intro-ul-aria-label-In-short-li-site-pill-t-label-14-.png)) | #16181B on #361818 | 16 states, 4 setups |
| 26 | 1.11 | 4.5 | `span.wf-body > span.wf-row > span.wf-stack.wf-grow > span.wf-label.wf-text` (12px) | Why I still keep notes in plain text | /widgets | 390x844 light pre-launch | scroll y=38962 @settled, frame 80, t=32506ms, y=38962 ([crop](crops/page-widgets-390x844-light-prelaunch--f80--span-wf-body-span-wf-row-span-wf-stack-wf-grow-span-wf-label-wf-text-Why-I-still-keep-note.png)) | #F4F1EA on #E8E6E1 | 12 states, 12 setups |
| 27 | 1.11 | 4.5 | `span.wf-body > span.wf-well > span.wf-row > span.wf-code-m.wf-text` (12px) | + 4 more keys | /widgets | 390x844 light pre-launch | scroll y=30866 @settled, frame 64, t=26469ms, y=30866 ([crop](crops/page-widgets-390x844-light-prelaunch--f64--span-wf-body-span-wf-well-span-wf-row-span-wf-code-m-wf-text-4-more-keys.png)) | #F4F1EA on #E8E6E1 | 4 states, 4 setups |
| 28 | 1.11 | 4.5 | `div.experience > header.topnav-wrap > div.menu-sheet > a.menu-link` (18px 600) | Docs | /widgets | 390x844 light pre-launch | phone menu open @0ms, frame 85, t=35830ms ([crop](crops/page-widgets-390x844-light-prelaunch--f85--div-experience-header-topnav-wrap-div-menu-sheet-a-menu-link-Docs.png)) | #1B2220 on #212648 | 4 states, 4 setups |
| 29 | 1.11 | 4.5 | `div.hero-card-wrap.hero-intro > ul[aria-label="In short"] > li.site-pill.t-label > span` (12px) | One payment, lifetime | / (CSS glass) | 1440x900 light pre-launch | scene Focus to Game @50ms, frame 19, t=10372ms ([crop](crops/scenes-nogl-1440x900-light-prelaunch--f19--div-hero-card-wrap-hero-intro-ul-aria-label-In-short-li-site-pill-t-label-span-One-payment.png)) | #16181B on #371818 | 6 states, 2 setups |
| 30 | 1.12 | 4.5 | `div > div.glass.tray > button.t-title > span` (14px 600) | Clear | / (CSS glass) | 390x844 light pre-launch | scene Focus to Game @200ms, frame 22, t=11215ms ([crop](crops/scenes-nogl-390x844-light-prelaunch--f20--div-div-glass-tray-button-t-title-span-Clear.png)) | #908883 on #FF5A36 | 27 states, 10 setups |
| 31 | 1.13 | 4.5 | `header.topnav-wrap > nav.topnav.is-over-page > span > p.refund-note.t-small` (14px) | 14-day refund | /wallpapers | 390x844 light launched | scroll y=9177 @settled, frame 22, t=11228ms, y=9177 ([crop](crops/page-wallpapers-390x844-light-launched--f22--header-topnav-wrap-nav-topnav-is-over-page-span-p-refund-note-t-small-14-day-refund.png)) | #1B1F1D @80% on #2F2737 | 4 states, 4 setups |
| 32 | 1.13 | 4.5 | `header.topnav-wrap > nav.topnav.is-over-page > span > p.refund-note.t-small` (14px) | 14-day refund | /widgets | 390x844 light launched | scroll y=40668 @settled, frame 84, t=34315ms, y=40668 ([crop](crops/page-widgets-390x844-light-launched--f84--header-topnav-wrap-nav-topnav-is-over-page-span-p-refund-note-t-small-14-day-refund.png)) | #1B1F1D @80% on #2F2737 | 6 states, 6 setups |
| 33 | 1.13 | 4.5 | `header.topnav-wrap > nav.topnav.is-over-page > span > p.refund-note.t-small` (14px) | 14-day refund | /privacy | 390x844 light launched | scroll y=4310 @settled, frame 21, t=6727ms, y=4310 ([crop](crops/page-privacy-390x844-light-launched--f21--header-topnav-wrap-nav-topnav-is-over-page-span-p-refund-note-t-small-14-day-refund.png)) | #1B1F1D @80% on #2F2737 | 2 states, 2 setups |
| 34 | 1.13 | 4.5 | `header.topnav-wrap > nav.topnav.is-over-page > span > p.refund-note.t-small` (14px) | 14-day refund | /refund | 390x844 light launched | scroll y=2224 @settled, frame 17, t=5273ms, y=2224 ([crop](crops/page-refund-390x844-light-launched--f17--header-topnav-wrap-nav-topnav-is-over-page-span-p-refund-note-t-small-14-day-refund.png)) | #1B1F1D @80% on #2F2737 | 2 states, 2 setups |
| 35 | 1.13 | 4.5 | `header.topnav-wrap > nav.topnav.is-over-page > span > p.refund-note.t-small` (14px) | 14-day refund | /terms | 390x844 light launched | scroll y=4514 @settled, frame 21, t=6645ms, y=4514 ([crop](crops/page-terms-390x844-light-launched--f21--header-topnav-wrap-nav-topnav-is-over-page-span-p-refund-note-t-small-14-day-refund.png)) | #1B1F1D @80% on #2F2737 | 2 states, 2 setups |
| 36 | 1.13 | 4.5 | `div.experience > header.topnav-wrap > div.menu-sheet > a.menu-link` (18px 600) | FAQ | /widgets | 390x844 light pre-launch | phone menu open @0ms, frame 85, t=35830ms ([crop](crops/page-widgets-390x844-light-prelaunch--f85--div-experience-header-topnav-wrap-div-menu-sheet-a-menu-link-FAQ.png)) | #1B2220 on #22284A | 4 states, 4 setups |
| 37 | 1.14 | 4.5 | `span.wf-stack > span.wf-row > span > span.wf-code-xl.wf-text` (18px) | :6379 | /widgets | 1440x900 light pre-launch | scroll y=13500 @settled, frame 28, t=21090ms, y=13500 ([crop](crops/page-widgets-1440x900-light-prelaunch--f28--span-wf-stack-span-wf-row-span-span-wf-code-xl-wf-text-6379.png)) | #F4F1EA on #E5E3DF | 4 states, 4 setups |
| 38 | 1.14 | 4.5 | `span.wf > span.wf-body > span.wf-stack > span.wf-code-xl.wf-text` (18px) | \d{2}:\d{2} | /widgets | 1536x816 light pre-launch | scroll y=13720 @settled, frame 36, t=14746ms, y=13720 ([crop](crops/page-widgets-1536x816-light-prelaunch--f36--span-wf-span-wf-body-span-wf-stack-span-wf-code-xl-wf-text-d-2-d-2.png)) | #F4F1EA on #E5E3DF | 2 states, 2 setups |
| 39 | 1.15 | 4.5 | `div.hero-col > div.hero-card-wrap.hero-intro > div.hi-text > p.hc-sub.t-body` (16px) | A dock, a live Island and seven Scenes for Windows 10 and 11 | / (CSS glass) | 390x844 light pre-launch | scene Stream to Chill @0ms, frame 54, t=18090ms ([crop](crops/scenes-nogl-390x844-light-prelaunch--f54--div-hero-col-div-hero-card-wrap-hero-intro-div-hi-text-p-hc-sub-t-body-A-dock-a-live-Islan.png)) | #E2DED6 on #F9C798 | 16 states, 6 setups |
| 40 | 1.15 | 4.5 | `button.wpg-card > span.wf > span.wf-head > span.wf-head-title.wf-label` (12px) | Read later | /widgets | 390x844 light pre-launch | scroll y=39468 @settled, frame 81, t=32825ms, y=39468 ([crop](crops/page-widgets-390x844-light-prelaunch--f81--button-wpg-card-span-wf-span-wf-head-span-wf-head-title-wf-label-Read-later.png)) | #E2DED6 on #D1D0CC | 4 states, 4 setups |
| 41 | 1.16 | 4.5 | `header.topnav-wrap > nav.topnav.is-over-page > div.nav-links > a.t-nav` (14px) | Widgets | /wallpapers | 1440x900 light pre-launch | scroll y=8640 @settled, frame 20, t=11388ms, y=8640 ([crop](crops/page-wallpapers-1440x900-light-prelaunch--f20--header-topnav-wrap-nav-topnav-is-over-page-div-nav-links-a-t-nav-Widgets.png)) | #1B1F1D on #28283C | 4 states, 4 setups |
| 42 | 1.16 | 4.5 | `div.experience > header.topnav-wrap > div.menu-sheet > a.menu-link` (18px 600) | Scenes | /widgets | 390x844 light pre-launch | phone menu open @0ms, frame 85, t=35830ms ([crop](crops/page-widgets-390x844-light-prelaunch--f85--div-experience-header-topnav-wrap-div-menu-sheet-a-menu-link-Scenes.png)) | #1B2220 on #24294E | 4 states, 4 setups |
| 43 | 1.17 | 4.5 | `div.td-toast.gc-surface > div > span > span.td-toast-body` (12px) | Pricing page copy is in. Can you check the refund line befor | / | 390x844 dark pre-launch | scroll y=0 @settled, frame 12, t=12379ms ([crop](crops/page-390x844-dark-prelaunch--f12--div-td-toast-gc-surface-div-span-span-td-toast-body-Pricing-page-copy-is-in-Can-you-check-.png)) | #2A2E33 on #383741 | 3 states, 2 setups |
| 44 | 1.17 | 4.5 | `div.experience > header.topnav-wrap > div.menu-sheet > a.menu-link` (18px 600) | Pricing | /widgets | 390x844 light pre-launch | phone menu open @0ms, frame 85, t=35830ms ([crop](crops/page-widgets-390x844-light-prelaunch--f85--div-experience-header-topnav-wrap-div-menu-sheet-a-menu-link-Pricing.png)) | #1B2220 on #242A4E | 4 states, 4 setups |
| 45 | 1.17 | 4.5 | `header.topnav-wrap > nav.topnav > div.nav-links > a.t-nav` (14px) | Wallpapers | / (CSS glass) | 1440x900 light pre-launch | scene Chill to Night @50ms, frame 73, t=24609ms ([crop](crops/scenes-nogl-1440x900-light-prelaunch--f73--header-topnav-wrap-nav-topnav-div-nav-links-a-t-nav-Wallpapers.png)) | #1B1F1D on #212B3C | 5 states, 2 setups |
| 46 | 1.18 | 4.5 | `span#_R_6ra8jautb_-label > span` (12px) | Glass | / (CSS glass) | 390x844 dark pre-launch | scene Focus to Game @0ms, frame 18, t=10389ms ([crop](crops/scenes-nogl-390x844-dark-prelaunch--f18--span-R-6ra8jautb-label-span-Glass.png)) | #2A2E33 on #351919 | 24 states, 8 setups |
| 47 | 1.18 | 4.5 | `div.experience > header.topnav-wrap > div.menu-sheet > a.menu-link` (18px 600) | Wallpapers | /widgets | 390x844 light pre-launch | phone menu open @0ms, frame 85, t=35830ms ([crop](crops/page-widgets-390x844-light-prelaunch--f85--div-experience-header-topnav-wrap-div-menu-sheet-a-menu-link-Wallpapers.png)) | #1B2220 on #252A50 | 4 states, 4 setups |
| 48 | 1.18 | 4.5 | `div.hk-keys.hk14 > div[aria-label="Scenes"] > button.hc-seg-key.t-title > span` (14px 600) | Desktop | / (CSS glass) | 1440x900 light pre-launch | scene Focus to Game @50ms, frame 19, t=10372ms ([crop](crops/scenes-nogl-1440x900-light-prelaunch--f19--div-hk-keys-hk14-div-aria-label-Scenes-button-hc-seg-key-t-title-span-Desktop.png)) | #16181B on #43191A | 16 states, 4 setups |
| 49 | 1.19 | 4.5 | `header.topnav-wrap > nav.topnav.is-over-page > div.nav-links > a.t-nav` (14px) | Widgets | /widgets | 1440x900 light pre-launch | first paint @frame0, frame 0, t=4612ms ([crop](crops/page-widgets-1440x900-light-prelaunch--f0--header-topnav-wrap-nav-topnav-is-over-page-div-nav-links-a-t-nav-Widgets.png)) | #1B1F1D on #262A47 | 7 states, 7 setups |
| 50 | 1.19 | 4.5 | `header.topnav-wrap > nav.topnav > div.nav-links > a.t-nav` (14px) | Widgets | / (CSS glass) | 1440x900 light pre-launch | scene Chill to Night @50ms, frame 73, t=24609ms ([crop](crops/scenes-nogl-1440x900-light-prelaunch--f73--header-topnav-wrap-nav-topnav-div-nav-links-a-t-nav-Widgets.png)) | #1B1F1D on #222C3F | 5 states, 2 setups |

## Job notes

- page / 1440x900 dark prelaunch: 1 frames changed between the two shots (measured anyway)
- page / 390x844 light prelaunch: 2 frames changed between the two shots (measured anyway)
- page / 390x844 light launched: 3 frames changed between the two shots (measured anyway)
- page / 390x844 dark prelaunch: 6 frames changed between the two shots (measured anyway)
- page / 390x844 dark launched: 6 frames changed between the two shots (measured anyway)
- scenes / 1440x900 light prelaunch: 32 frames changed between the two shots (measured anyway)
- hero / 1440x900 light prelaunch: phone menu: no visible opener (.topnav-menu) at this size
- scenes-nogl / 1440x900 light prelaunch: 24 frames changed between the two shots (measured anyway)
- scenes / 1440x900 light launched: 31 frames changed between the two shots (measured anyway)
- hero / 1440x900 light launched: phone menu: no visible opener (.topnav-menu) at this size
- scenes / 1440x900 dark prelaunch: 31 frames changed between the two shots (measured anyway)
- hero / 1440x900 dark prelaunch: phone menu: no visible opener (.topnav-menu) at this size
- scenes-nogl / 1440x900 dark prelaunch: 23 frames changed between the two shots (measured anyway)
- scenes / 1440x900 dark launched: 28 frames changed between the two shots (measured anyway)
- hero / 1440x900 dark launched: phone menu: no visible opener (.topnav-menu) at this size
- scenes / 390x844 light prelaunch: 3 frames changed between the two shots (measured anyway)
- hero / 390x844 light prelaunch: control center: no visible opener (#top [aria-label*="Opens quick settings"], #top [aria-label*="Opens the tray menu"]) at this size; calendar flyout: no visible opener (#top button[aria-label*="alendar"]) at this size; notifications flyout: no visible opener (#top button[aria-label*="otification"]) at this size; 6 frames changed between the two shots (measured anyway)
- scenes / 390x844 light launched: 5 frames changed between the two shots (measured anyway)
- hero / 390x844 light launched: control center: no visible opener (#top [aria-label*="Opens quick settings"], #top [aria-label*="Opens the tray menu"]) at this size; calendar flyout: no visible opener (#top button[aria-label*="alendar"]) at this size; notifications flyout: no visible opener (#top button[aria-label*="otification"]) at this size; 6 frames changed between the two shots (measured anyway)
- scenes / 390x844 dark prelaunch: 9 frames changed between the two shots (measured anyway)
- hero / 390x844 dark prelaunch: control center: no visible opener (#top [aria-label*="Opens quick settings"], #top [aria-label*="Opens the tray menu"]) at this size; calendar flyout: no visible opener (#top button[aria-label*="alendar"]) at this size; notifications flyout: no visible opener (#top button[aria-label*="otification"]) at this size; 5 frames changed between the two shots (measured anyway)
- scenes / 390x844 dark launched: 8 frames changed between the two shots (measured anyway)
- hero / 390x844 dark launched: control center: no visible opener (#top [aria-label*="Opens quick settings"], #top [aria-label*="Opens the tray menu"]) at this size; calendar flyout: no visible opener (#top button[aria-label*="alendar"]) at this size; notifications flyout: no visible opener (#top button[aria-label*="otification"]) at this size; 1 frames changed between the two shots (measured anyway)
- page / 1536x816 light launched: 1 frames changed between the two shots (measured anyway)
- page / 1920x1080 light prelaunch: 1 frames changed between the two shots (measured anyway)
- page / 1920x1080 light launched: 1 frames changed between the two shots (measured anyway)

