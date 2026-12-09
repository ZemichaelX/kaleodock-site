# Hero wallpaper quality at 100% (round 17b)

The owner asked whether an 11 KB hero at 1440 holds up at 100% on a 1x and a 2x screen.

**Finding.** The pack's hero crops carry a fine grain (dither) that hides 8-bit banding in
their soft backgrounds. AVIF q60 4:2:0 (round 17's setting) smoothed it away: at 100% the
backgrounds show contour bands, and the WebP fallback (q85) showed blocky steps with a tint
shift. Stretching the contrast 6 to 8x makes it plain (the "-x8" sheets, the
page-*-old-new.jpg strips: old, new, old stretched, new stretched).

**Settings tried** (enc.mjs, metric.py, stretch.py; 1440 and 2880 wide, Four petals, Code,
Night, Focus): AVIF q60 4:2:0, q75/q82/q88/q92 4:4:4 8-bit, q80/q84/q86/q88 10-bit 4:4:4,
WebP q85/q92/q95/near-lossless, JPEG q90 4:4:4.

**Chosen** (scripts/wallpapers-build.mjs): every hero crop as 10-bit 4:4:4 AVIF, q88 up to
1920 wide and q84 above (2x and 4K), fallback JPEG q90 4:4:4 (WebP stays blocky in these
gradients even at q95; near-lossless WebP is 420 KB+). The grain survives; no banding or
blocks at 1x or 2x.

| File | Before | After |
|---|---|---|
| 1440 hero at 1x (Four petals) | 11 KB | 46 KB |
| 1440 hero at 1x, all walls | 8 to 19 KB | 39 to 67 KB (glass sunrise 103 KB) |
| 1440 hero at 2x (2880 wide) | 18 to 46 KB | 92 to 207 KB |
| largest AVIF hero (4K, 3840 wide, screens 2400+ wide) | 60 KB | 225 KB |

Desk mocks, thumbnails and gallery sizes keep AVIF q60 / WebP q85: they show small.
