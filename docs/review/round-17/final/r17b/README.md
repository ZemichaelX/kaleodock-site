# Round 17b: owner's answers on PR #19

Builds compared: **before** = 9fd5cbd (round-17 merged with main, before 17b), **after** =
9df1e44 (all of 17b). Both with the launch signup card on, as on Vercel.

## Contrast (contrast/, docs/review/round-17/scripts/contrast.js, CSS glass)

| Scheme | Size | Set | Runs | Below | Lowest text | Lowest icon |
|---|---|---|---|---|---|---|
| light | 1440x900 | matrix + sweep | 197 | 0 | 4.59 | 3.52 |
| light | 1366x768 | matrix | 63 | 0 | 4.59 | 3.52 |
| light | 1280x720 | matrix | 63 | 0 | 4.59 | 3.52 |
| dark | 1440x900 | Desktop in 4 glass styles + sweep of the night pair | 8 | 0 | 5.03 | 4.84 |
| dark | 1366x768 | same | 8 | 0 | 5.03 | 4.84 |
| dark | 1280x720 | same | 8 | 0 | 5.03 | 4.84 |

Dark mode changes only the Desktop with no pick (a pick wins in either scheme), so the dark
runs cover the Desktop in every glass style and the dock and keys over the night pair.

## accent/chip (../chips/, scripts/chips.js)
Every element filled with accent/chip that carries text, measured against its fill. Home in
all eight Scenes (with the dock's picker open), /widgets, /wallpapers, /terms, /thanks.
- light: 38 chips, 0 below 5.6:1, lowest 5.63 (Desktop, as the table predicts); the eight
  token values match the design table.
- dark: 37 chips, 0 below 5.6:1, lowest 5.63.
A few large buttons are counted where their fill happens to equal the chip colour (Game and
Night, where accent/chip equals accent/base); they pass too.

## Scene switching (switch-17b.txt)
16 switches per run, interleaved, SwiftShader, CSS glass. Long tasks: before 0, 0, 0, 0;
after 0, 0, 0, 1 (one 54 ms). Frame counts the same within noise.

## LCP (lcp-17b.txt, lcp-17b-net.txt, lcp-prio.txt)
CPU 4x, cold context, LCP element is the hero text in every run.

| | 1440 | 390 |
|---|---|---|
| unthrottled, 9 runs, before | 388 ms | 328 ms |
| unthrottled, 9 runs, after | 360 ms | 300 ms |
| 10 Mbps / 40 ms, 5 runs, before | 516 ms | 444 ms |
| 10 Mbps / 40 ms, 5 runs, after | 624 ms | 508 ms |

On a fast connection there is no regression. On a throttled 10 Mbps link the larger hero
(47 KB instead of 12 KB at 1440, 115 KB instead of 15 KB on a 3x phone) is the only extra
download before LCP and costs about 60 to 110 ms of text LCP: the quality-for-bytes trade
the owner asked for. Dropping the hero's high fetch priority (lcp-prio.txt) helped the phone
slightly, did not clearly help 1440 and delays the wallpaper itself, so it stays high.

## Hero quality (../../hero-quality/)
See the README there: the pack's grain is kept (no banding), 10-bit 4:4:4 AVIF q88/q84,
JPEG q90 fallback.
