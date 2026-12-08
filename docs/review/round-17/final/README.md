# Round 17: final checks on the merged branch

Two builds, both with the launch signup form on (as on Vercel; the hero card shows):
- **before:** 53b2865 (round-17 with the short-screen work, the old wallpapers), port 3410
- **after:** round-17 with the new wallpapers, port 3411

## Scene switching (switch-ab-card.txt)
16 switches per run (Alt+1..7, Alt+0, twice, 1.2s apart), builds interleaved, 4 pairs.
SwiftShader under Xvfb, CSS glass (WebGL does not start on software rendering here).

| | long tasks per 16 switches | average |
|---|---|---|
| before | 7, 4, 4, 11 | 6.5 |
| after | 3, 1, 4, 3 | 2.75 |

The after build also draws more frames in every pair (46 to 59 against 28 to 35). Frame
times are software rendering and say nothing about a GPU; the owner's GPU test decides fps.
An earlier pair of runs without the signup card gave the same picture (3.0 before, 1.5 after).

## LCP (lcp-card.txt)
Cold context each run, CPU throttled 4x, 9 runs each, interleaved. The LCP element is the
hero text in both builds (Chrome doesn't count the full-screen wallpaper).

| | 1440x900 median | 390 median |
|---|---|---|
| before | 536 ms | 392 ms |
| after | 492 ms | 360 ms |

No regression at either size.

## Scene screenshots (../scenes/)
Every Scene (Desktop, then Alt+1..7) at 1440x900, 1366x768, 1920x1080 (1x) and 390x844 (2x),
3s after each switch. Contact sheets: sheet-*.jpg. Script: shots.js.

Worth knowing: the Stream Scene's Slack toast (a Windows-style notification that times out)
covers the bottom of the Focus card at 1366x768 while it shows. It sits over the desk like a
real toast; it is the same toast as in round 16.
