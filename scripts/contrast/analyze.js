/*
 * Pixel half of the contrast check: runs in a blank, unthrottled page of its own
 * (scripts/contrast/run.mjs). It gets the two screenshots of one frozen frame (with ink,
 * and with all text and the collected icons transparent) and the items from probe.js,
 * and returns per item:
 *
 *   painted  whether any pixel of its boxes changed between the shots (if not, the text is
 *            not on screen: covered, masked or transparent, and is skipped)
 *   ratio    the contrast the check judges by: the 10th percentile worst background pixel within 3 px of its glyphs
 *            (inside the text's own opaque fill when it has one: probe.js, backing).
 *            Normally the ink is the computed colour composited (with its opacity chain)
 *            over each background pixel, which is what the glyph's core really paints and
 *            does not suffer from anti-aliasing. For text under a blend mode or filter, for
 *            gradient (background-clip) text and for icons without a readable fill, the ink
 *            is the most extreme glyph pixel of the first shot instead.
 *   pxRatio  the same judged with the glyph pixels (for reference in the report)
 *   ink, bg  hex of the ink and of the background pixel at the 10th percentile
 *   crop     a PNG of the item from the first shot, when it fails (2x, for reading)
 */
window.__kdcAnalyze = async ({ s1, s2, items, crops }) => {
  const load = async (b64) => {
    const blob = await (await fetch(`data:image/png;base64,${b64}`)).blob();
    const bmp = await createImageBitmap(blob);
    const c = new OffscreenCanvas(bmp.width, bmp.height);
    const x = c.getContext("2d", { willReadFrequently: true });
    x.drawImage(bmp, 0, 0);
    return { w: bmp.width, h: bmp.height, d: x.getImageData(0, 0, bmp.width, bmp.height).data, bmp };
  };
  const tA0 = performance.now();
  const A = await load(s1);
  const B = await load(s2);
  const tA1 = performance.now();
  const W = A.w;
  const H = A.h;
  const lin = new Float64Array(256);
  for (let i = 0; i < 256; i++) {
    const v = i / 255;
    lin[i] = v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
  }
  const linF = (v) => {
    v = Math.max(0, Math.min(255, v)) / 255;
    return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
  };
  const L = (r, g, b) => 0.2126 * lin[r] + 0.7152 * lin[g] + 0.0722 * lin[b];
  const LF = (r, g, b) => 0.2126 * linF(r) + 0.7152 * linF(g) + 0.0722 * linF(b);
  const cr = (a, b) => (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
  const hex = (r, g, b) => "#" + [r, g, b].map((v) => Math.round(Math.max(0, Math.min(255, v))).toString(16).padStart(2, "0")).join("").toUpperCase();
  const pct = (arr, p) => {
    if (!arr.length) return null;
    const s = Float64Array.from(arr).sort();
    return s[Math.min(s.length - 1, Math.max(0, Math.floor(p * (s.length - 1))))];
  };

  const out = [];
  let cropsLeft = crops;
  // Which item last took each pixel (boxes can overlap: each pixel once per item).
  const stamp = new Uint32Array(W * H);
  const near = new Uint32Array(W * H);
  const NEAR = 3;
  let n = 0;
  for (const it of items) {
    n++;
    const idx = [];
    // Pixels a floating surface covers (probe.js, masks) are not this item's: stamp them first.
    for (const m of it.masks || [])
      for (let y = Math.max(0, m.y); y < Math.min(H, m.y + m.h); y++)
        for (let x = Math.max(0, m.x), row = y * W; x < Math.min(W, m.x + m.w); x++) stamp[row + x] = n + 0x80000000;
    for (const b of it.boxes) {
      for (let y = Math.max(0, b.y); y < Math.min(H, b.y + b.h); y++)
        for (let x = Math.max(0, b.x), row = y * W; x < Math.min(W, b.x + b.w); x++) {
          const i = row + x;
          if (stamp[i] !== n && stamp[i] !== n + 0x80000000) {
            stamp[i] = n;
            idx.push(i);
          }
        }
    }
    if (!idx.length) {
      out.push({ painted: false });
      continue;
    }
    const glyph = [];
    for (const i of idx) {
      const o = i * 4;
      const d = Math.max(Math.abs(A.d[o] - B.d[o]), Math.abs(A.d[o + 1] - B.d[o + 1]), Math.abs(A.d[o + 2] - B.d[o + 2]));
      if (d >= 32) glyph.push(i);
    }
    if (glyph.length < 3) {
      // KD-015: no pixel moved by 32 between the ink-on and ink-off shots. Either nothing of the
      // item is painted (covered, empty), or its ink is nearly the colour behind it, which is
      // exactly the failure this check is for (the email field's mail icon, off-white on the
      // off-white field, 1.04:1, was skipped as "not painted"). With the item's ink known from
      // its styles, it is blended over the background shot in its boxes: under 1.5:1 that is a
      // near-invisible glyph and counts, measured from styles; anything more stays not painted.
      if (it.ink && !it.pixelInk && it.ink[3] * (it.opacity ?? 1) > 0.5) {
        let r = 0;
        let g = 0;
        let bl = 0;
        for (const i of idx) {
          r += B.d[i * 4];
          g += B.d[i * 4 + 1];
          bl += B.d[i * 4 + 2];
        }
        const bg = [r / idx.length, g / idx.length, bl / idx.length];
        const a = Math.min(1, it.ink[3] * (it.opacity ?? 1));
        const ink = [0, 1, 2].map((k) => it.ink[k] * a + bg[k] * (1 - a));
        const ratio = cr(LF(...ink), LF(...bg));
        if (ratio < 1.5) {
          out.push({ painted: true, fromStyle: true, ratio: Math.round(ratio * 100) / 100, pxRatio: null, ink: hex(...ink), bg: hex(...bg), bgMedian: null });
          continue;
        }
      }
      out.push({ painted: false, glyph: glyph.length });
      continue;
    }
    // Background: the second shot's pixels behind and around the glyphs (within NEAR px of a
    // glyph pixel, inside the item's boxes), subsampled on big items. A line box is often
    // taller or wider than the chip or badge the text sits on; what is next to the strokes
    // is what the eye compares them with.
    const nearIdx = [];
    for (const i of glyph) {
      const gx = i % W;
      const gy = (i - gx) / W;
      for (let y = Math.max(0, gy - NEAR); y <= Math.min(H - 1, gy + NEAR); y++)
        for (let x = Math.max(0, gx - NEAR); x <= Math.min(W - 1, gx + NEAR); x++) {
          const j = y * W + x;
          if (stamp[j] === n && near[j] !== n) {
            near[j] = n;
            nearIdx.push(j);
          }
        }
    }
    // Round 32: text on an opaque fill of its own (probe.js, backing) is judged against that fill:
    // the band's pixels outside its rounded box, 1 px in from the anti-aliased edge, are left out.
    if (it.backing) {
      const k = it.backing;
      const x0 = k.x + 1;
      const y0 = k.y + 1;
      const x1 = k.x + k.w - 1;
      const y1 = k.y + k.h - 1;
      const r = Math.max(0, k.r - 1);
      const inside = (j) => {
        const px = (j % W) + 0.5;
        const py = Math.floor(j / W) + 0.5;
        if (px < x0 || px > x1 || py < y0 || py > y1) return false;
        const cx = px < x0 + r ? x0 + r : px > x1 - r ? x1 - r : px;
        const cy = py < y0 + r ? y0 + r : py > y1 - r ? y1 - r : py;
        return (px - cx) ** 2 + (py - cy) ** 2 <= r * r;
      };
      let kept = 0;
      for (const j of nearIdx) if (inside(j)) kept++;
      if (kept >= 3) {
        let w = 0;
        for (let q = 0; q < nearIdx.length; q++) if (inside(nearIdx[q])) nearIdx[w++] = nearIdx[q];
        nearIdx.length = w;
      }
    }
    const step = Math.max(1, Math.floor(nearIdx.length / 20000));
    const bgL = [];
    const bgPx = [];
    for (let k = 0; k < nearIdx.length; k += step) {
      const o = nearIdx[k] * 4;
      bgPx.push(o);
      bgL.push(L(B.d[o], B.d[o + 1], B.d[o + 2]));
    }
    const bgMed = pct(bgL, 0.5);
    // Glyph pixels in the ink's direction: the extreme ones (5th or 95th percentile luminance).
    const gL = glyph.map((i) => L(A.d[i * 4], A.d[i * 4 + 1], A.d[i * 4 + 2]));
    const gMean = gL.reduce((a, b) => a + b, 0) / gL.length;
    let lighter = gMean > bgMed;
    if (it.ink && !it.pixelInk) lighter = LF(it.ink[0], it.ink[1], it.ink[2]) > bgMed;
    const order = glyph.map((g, k) => k).sort((a, b) => gL[a] - gL[b]);
    const pick = order[lighter ? Math.floor(0.95 * (order.length - 1)) : Math.floor(0.05 * (order.length - 1))];
    const po = glyph[pick] * 4;
    const pxInk = [A.d[po], A.d[po + 1], A.d[po + 2]];
    const pxInkL = gL[pick];

    // Per background pixel contrast, then the 10th percentile worst.
    const rPx = [];
    const rCalc = [];
    const a = it.ink ? Math.max(0, Math.min(1, it.ink[3] * it.opacity)) : 0;
    for (let k = 0; k < bgPx.length; k++) {
      const o = bgPx[k];
      rPx.push(cr(pxInkL, bgL[k]));
      if (it.ink && !it.pixelInk) {
        const ir = a * it.ink[0] + (1 - a) * B.d[o];
        const ig = a * it.ink[1] + (1 - a) * B.d[o + 1];
        const ib = a * it.ink[2] + (1 - a) * B.d[o + 2];
        rCalc.push(cr(LF(ir, ig, ib), bgL[k]));
      }
    }
    // KD-295: a mark (a ring's sweep, a bar) is a broad shape, not a stroke a letter hangs on: it is
    // judged by the middle of what is around it, as the app's own test does, not by its worst tenth.
    const at = it.middle ? 0.5 : 0.1;
    const pxRatio = pct(rPx, at);
    let calcRatio = rCalc.length ? pct(rCalc, at) : null;
    // Round 33: text on a fully opaque fill of its own, drawn at full opacity, is judged against
    // that fill's colour, not its pixels. The fill moves with the text, so on screen the pair is
    // fixed; but in a frame where the panel is still moving on the compositor (the Edit tray's
    // open spring), the box read in the page and the pixels in the screenshot can be a frame
    // apart, and the band 1 px inside the box took in the glass beside the chip (the Calendar
    // chip's "Sat", 5.59:1 on screen, read 4.39). A fill below full alpha, or text that is
    // fading, keeps the pixel reading: then what shows through is real.
    const solid = it.backing?.fill && it.backing.fill[3] >= 0.999 && a >= 0.999 && it.ink && !it.pixelInk;
    if (solid) {
      const f = it.backing.fill;
      calcRatio = cr(LF(it.ink[0], it.ink[1], it.ink[2]), LF(f[0], f[1], f[2]));
    }
    const ratio = calcRatio ?? pxRatio;
    // The background pixel at the 10th percentile (for the report's hex).
    const src = rCalc.length ? rCalc : rPx;
    const target = ratio;
    let bgAt = 0;
    let best = Infinity;
    for (let k = 0; k < src.length; k++) {
      const dd = Math.abs(src[k] - target);
      if (dd < best) {
        best = dd;
        bgAt = bgPx[k];
      }
    }
    const inkHex = it.ink && !it.pixelInk ? hex(it.ink[0], it.ink[1], it.ink[2]) + (a < 0.999 ? ` @${Math.round(a * 100)}%` : "") : hex(...pxInk);
    const res = {
      painted: true,
      ratio: Math.round(ratio * 100) / 100,
      pxRatio: Math.round(pxRatio * 100) / 100,
      ink: inkHex,
      bg: solid ? hex(Math.round(it.backing.fill[0]), Math.round(it.backing.fill[1]), Math.round(it.backing.fill[2])) : hex(B.d[bgAt], B.d[bgAt + 1], B.d[bgAt + 2]),
      bgMedian: Math.round(bgMed * 1000) / 1000,
    };
    if (ratio < it.required && cropsLeft > 0) {
      cropsLeft--;
      let x0 = Infinity;
      let y0 = Infinity;
      let x1 = -Infinity;
      let y1 = -Infinity;
      for (const b of it.boxes) {
        x0 = Math.min(x0, b.x);
        y0 = Math.min(y0, b.y);
        x1 = Math.max(x1, b.x + b.w);
        y1 = Math.max(y1, b.y + b.h);
      }
      x0 = Math.max(0, x0 - 8);
      y0 = Math.max(0, y0 - 8);
      x1 = Math.min(W, x1 + 8);
      y1 = Math.min(H, y1 + 8);
      const cw = Math.min(x1 - x0, 900);
      const ch = Math.min(y1 - y0, 400);
      const c = new OffscreenCanvas(cw * 2, ch * 2);
      const x = c.getContext("2d");
      x.imageSmoothingEnabled = false;
      x.drawImage(A.bmp, x0, y0, cw, ch, 0, 0, cw * 2, ch * 2);
      const blob = await c.convertToBlob({ type: "image/png" });
      const buf = new Uint8Array(await blob.arrayBuffer());
      let s = "";
      for (let i = 0; i < buf.length; i += 0x8000) s += String.fromCharCode(...buf.subarray(i, i + 0x8000));
      res.crop = btoa(s);
    }
    out.push(res);
  }
  window.__kdcT = [Math.round(tA1 - tA0), Math.round(performance.now() - tA1)];
  return out;
};
