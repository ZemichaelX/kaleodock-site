# Contrast: final run (round 25b)

The full matrix of `scripts/contrast/run.mjs` (every route, 1440x900, 1536x816, 1920x1080 and
390x844, Light and Dark system themes, before and after launch, CPU 4x slower, cache off, WebGL
glass on the software GPU; plus the home page on the CSS glass path), run locally in three shards
against `next start`.

**Result: 308 jobs, 0 failing measurements, 0 sideways-scroll failures, 0 job errors.**

## Where each job's numbers come from

| Jobs | Build (commit) | Why |
|---|---|---|
| 272 (all but the 36 below) | 207101d | the full run |
| `page /`, all 16 | 18dddfb | the Windows desktop labels changed after the full run (BeforeAfter) |
| `page /wallpapers`, all 16 | 3d1ba95 | the header's chips changed after the full run |
| `hero /` at 390x844, all 4 | 3d1ba95 | the wallpaper picker's chips changed after the full run |

The commits after 207101d change only the Windows desktop labels (BeforeAfter, home page section),
the /wallpapers header's Scene chips (18dddfb tried a darker well, 3d1ba95 reverted it for a
hover-only transition) and the wallpaper picker's chips (a hover-only transition), and docs; the jobs re-run above are every job that shows them, except the picker at the three
desktop sizes (its chips lost a background transition, nothing else). The probe and run.mjs are
the same in every run.

## Totals per route and job kind

"Crossfade", "Fading panel" and "Disabled" are failing measurements that are measured but not
counted (README, "Measured, but a failure is not counted"), summed over frames.

| Route | Job kind | Jobs | Frames | Measured | Failing | Crossfade 25-75% | Fading panel | Disabled |
|---|---|---:|---:|---:|---:|---:|---:|---:|
| / | hero | 16 | 1696 | 141780 | 0 | 55 | 128 | 109 |
| / | page | 16 | 1561 | 86635 | 0 | 0 | 14 | 0 |
| / | scenes | 16 | 2304 | 147093 | 0 | 79 | 229 | 0 |
| / | scenes-nogl | 4 | 576 | 26577 | 0 | 95 | 316 | 0 |
| /changelog | page | 16 | 375 | 9339 | 0 | 0 | 2 | 0 |
| /docs | page | 16 | 401 | 14591 | 0 | 0 | 7 | 0 |
| /docs/bring-back-the-taskbar | page | 16 | 417 | 14524 | 0 | 0 | 6 | 0 |
| /docs/install | page | 16 | 432 | 15504 | 0 | 0 | 11 | 0 |
| /docs/keyboard-shortcuts | page | 16 | 421 | 15925 | 0 | 0 | 6 | 0 |
| /docs/license-key | page | 16 | 458 | 16843 | 0 | 0 | 10 | 0 |
| /docs/move-to-a-new-pc | page | 16 | 407 | 14410 | 0 | 0 | 6 | 0 |
| /docs/privacy | page | 16 | 415 | 14808 | 0 | 0 | 6 | 0 |
| /docs/scenes | page | 16 | 433 | 17035 | 0 | 0 | 10 | 0 |
| /privacy | page | 16 | 515 | 17956 | 0 | 0 | 11 | 0 |
| /refund | page | 16 | 415 | 13105 | 0 | 0 | 10 | 0 |
| /roadmap | page | 16 | 400 | 12966 | 0 | 0 | 6 | 0 |
| /terms | page | 16 | 528 | 20224 | 0 | 0 | 13 | 0 |
| /thanks | page | 16 | 324 | 12471 | 0 | 0 | 0 | 0 |
| /wallpapers | page | 16 | 834 | 28301 | 0 | 0 | 20 | 0 |
| /widgets | page | 16 | 1620 | 116447 | 0 | 0 | 38 | 0 |

| Launch state and system theme | Jobs | Frames | Measured | Failing |
|---|---:|---:|---:|---:|
| launched dark | 76 | 3509 | 189591 | 0 |
| launched light | 76 | 3524 | 189356 | 0 |
| pre-launch dark | 78 | 3750 | 189049 | 0 |
| pre-launch light | 78 | 3749 | 188538 | 0 |

## Summary (scripts/contrast/summary.mjs over the merged report)

308 jobs, 14532 frames, 756534 text and icon measurements. **0 failing measurements** (0 element and state pairs), **0 sideways-scroll failures**.

Not measured (summed over frames): 1708014 hidden, 458450 faded below 10% opacity, 2884064 outside the viewport or clipped, 42695 covered by another element, 54562 with no ink on screen; 229 failing measurements over the hero in the middle of its wallpaper's crossfade (25% to 75%), not counted; 849 failing measurements of text in a panel fading in or out as a whole, and 109 in disabled controls, not counted.

## Failing elements by route

Unique element and state pairs that fall below their ratio at least once (all sizes).

| Route | pre-launch light | pre-launch dark | launched light | launched dark | Worst |
|---|---:|---:|---:|---:|---:|
| / | 0 | 0 | 0 | 0 | - |
| /widgets | 0 | 0 | 0 | 0 | - |
| /wallpapers | 0 | 0 | 0 | 0 | - |
| /changelog | 0 | 0 | 0 | 0 | - |
| /docs | 0 | 0 | 0 | 0 | - |
| /docs/bring-back-the-taskbar | 0 | 0 | 0 | 0 | - |
| /docs/install | 0 | 0 | 0 | 0 | - |
| /docs/keyboard-shortcuts | 0 | 0 | 0 | 0 | - |
| /docs/license-key | 0 | 0 | 0 | 0 | - |
| /docs/move-to-a-new-pc | 0 | 0 | 0 | 0 | - |
| /docs/privacy | 0 | 0 | 0 | 0 | - |
| /docs/scenes | 0 | 0 | 0 | 0 | - |
| /privacy | 0 | 0 | 0 | 0 | - |
| /refund | 0 | 0 | 0 | 0 | - |
| /roadmap | 0 | 0 | 0 | 0 | - |
| /terms | 0 | 0 | 0 | 0 | - |
| /thanks | 0 | 0 | 0 | 0 | - |

## Job notes

- hero / 1920x1080 dark launched: phone menu: no visible opener (.topnav-menu) at this size
- hero / 1920x1080 light prelaunch: phone menu: no visible opener (.topnav-menu) at this size
- hero / 1536x816 dark prelaunch: phone menu: no visible opener (.topnav-menu) at this size
- hero / 1440x900 dark launched: phone menu: no visible opener (.topnav-menu) at this size
- hero / 1440x900 light launched: phone menu: no visible opener (.topnav-menu) at this size
- hero / 390x844 dark prelaunch: control center: no visible opener (#top [aria-label*="Opens quick settings"], #top [aria-label*="Opens the tray menu"]) at this size; calendar flyout: no visible opener (#top button[aria-label*="alendar"]) at this size; notifications flyout: no visible opener (#top button[aria-label*="otification"]) at this size
- hero / 1920x1080 dark prelaunch: phone menu: no visible opener (.topnav-menu) at this size
- hero / 1536x816 light prelaunch: phone menu: no visible opener (.topnav-menu) at this size
- hero / 1440x900 light prelaunch: phone menu: no visible opener (.topnav-menu) at this size
- hero / 390x844 dark launched: control center: no visible opener (#top [aria-label*="Opens quick settings"], #top [aria-label*="Opens the tray menu"]) at this size; calendar flyout: no visible opener (#top button[aria-label*="alendar"]) at this size; notifications flyout: no visible opener (#top button[aria-label*="otification"]) at this size
- hero / 390x844 light prelaunch: control center: no visible opener (#top [aria-label*="Opens quick settings"], #top [aria-label*="Opens the tray menu"]) at this size; calendar flyout: no visible opener (#top button[aria-label*="alendar"]) at this size; notifications flyout: no visible opener (#top button[aria-label*="otification"]) at this size
- hero / 1920x1080 light launched: phone menu: no visible opener (.topnav-menu) at this size
- hero / 1536x816 dark launched: phone menu: no visible opener (.topnav-menu) at this size
- hero / 1536x816 light launched: phone menu: no visible opener (.topnav-menu) at this size
- hero / 1440x900 dark prelaunch: phone menu: no visible opener (.topnav-menu) at this size
- hero / 390x844 light launched: control center: no visible opener (#top [aria-label*="Opens quick settings"], #top [aria-label*="Opens the tray menu"]) at this size; calendar flyout: no visible opener (#top button[aria-label*="alendar"]) at this size; notifications flyout: no visible opener (#top button[aria-label*="otification"]) at this size

## Changes to the test this round, and why (all in scripts/contrast/README.md)

Exclusions (each counted in every job's `excluded`, listed above):

- `crossfade`: a failure over the hero while its wallpaper crossfade paints 25% to 75% of the new
  wallpaper. The tone changes as one piece at the half (docs/tone.md), so in that window the
  picture is a dissolve of a light and a dark wallpaper. Outside it every failure counts.
- `fading`: text inside an element in a finite opacity fade (CSS or Web Animation held below
  0.98, or an inline opacity a script moves frame to frame): a panel opening or closing. The
  frames before and after are measured.
- `inactive`: disabled controls (`:disabled`, `aria-disabled="true"`); WCAG sets no ratio for them.
- Pictures that are not glyphs (`LOGOS` in probe.js): brand marks in the widget frame
  (`svg.wf-logo`), Fluent Emoji (`svg.wf-emoji`), weather illustrations (`svg.weather-glyph`),
  widget key art (`svg.wf-art`).

Corrections to how a frame is read (not exclusions):

- Floating surfaces (fixed or sticky, with their drop shadow) are masked out of the glyphs and
  background of text that runs partly under them.
- A text-shadow stays in the background shot (it is part of what is behind the glyphs).
- `oklch()`, `lab()` and `color-mix()` inks are read through a canvas pixel; gradient-painted
  icons are judged by their pixels.
- The page clock covers timers too; MessageChannel and idle callbacks are held while frozen;
  a frame is frozen in a task right after it rendered; an action is frozen after its first
  rendered frame.
- A frame that pauses an animation whose start time has not resolved first goes through a style
  change and a throwaway screenshot, so the compositor shows the paused frame in both shots.
- A renderer crash recreates the page and runs the job again once. CI: 40 shards, 20 at a time.

## Performance

`PORTS=3420 RUNS=3 GL=1 node docs/review/round-17/r17d/switch4x.js` on 3d1ba95: forced style or
layout over 5 ms 0 in all three runs (fps 13.4, 12.4, 12.2). With `Q="&checkout=1"`: 0 in all
three (fps 11.9, 12.4, 6.0).
