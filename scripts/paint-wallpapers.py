#!/usr/bin/env python3
"""
Paints the placeholder wallpapers for the Wallpapers section.

    python3 scripts/paint-wallpapers.py            # everything
    python3 scripts/paint-wallpapers.py nature     # one category
    python3 scripts/paint-wallpapers.py nature:3   # one wallpaper

Writes public/painted/<category>/NN.webp (1920 x 1200) and NN-thumb.webp
(480 x 300), plus public/painted/manifest.json (name and light/dark tone of
each, in order).

Everything is painted here from maths: gradients in OKLab, value noise,
height fields lit and refracted, layered silhouettes. No photos, nothing
downloaded. Seeds are fixed, so a run gives the same files every time.

public/wallpapers/ belongs to the owner and is never written. Owner files in
public/wallpapers/<category>/ replace a painted tab at build time (see
src/lib/wallpaperGallery.server.ts).

Needs Python 3, numpy and Pillow (with WebP).
"""

from __future__ import annotations

import json
import math
import os
import re
import sys
from concurrent.futures import ProcessPoolExecutor

import numpy as np
from PIL import Image

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, "public", "painted")
W, H = 1920, 1200
A = W / H
TW, TH = 480, 300
F = np.float32

# ---------------------------------------------------------------- colour


def s2l(c):
    c = np.asarray(c, dtype=F)
    return np.where(c <= 0.04045, c / 12.92, ((c + 0.055) / 1.055) ** 2.4).astype(F)


def l2s(c):
    c = np.clip(c, 0, 1)
    return np.where(c <= 0.0031308, c * 12.92, 1.055 * np.power(c, 1 / 2.4) - 0.055).astype(F)


def hx(h: str):
    """Hex to linear RGB."""
    h = h.lstrip("#")
    return s2l([int(h[i : i + 2], 16) / 255 for i in (0, 2, 4)])


_M1 = np.array([[0.4122214708, 0.5363325363, 0.0514459929], [0.2119034982, 0.6806995451, 0.1073969566], [0.0883024619, 0.2817188376, 0.6299787005]], F)
_M2 = np.array([[0.2104542553, 0.7936177850, -0.0040720468], [1.9779984951, -2.4285922050, 0.4505937099], [0.0259040371, 0.7827717662, -0.8086757660]], F)
_M1i = np.linalg.inv(_M1).astype(F)
_M2i = np.linalg.inv(_M2).astype(F)


def lin2ok(c):
    lms = c @ _M1.T
    return np.cbrt(lms) @ _M2.T


def ok2lin(c):
    lms = (c @ _M2i.T) ** 3
    return lms @ _M1i.T


def ramp(t, stops):
    """Gradient through colour stops [(pos, '#hex'), ...], interpolated in OKLab."""
    t = np.asarray(t, F)
    pos = np.array([p for p, _ in stops], F)
    cols = np.stack([lin2ok(hx(c)) for _, c in stops]).astype(F)
    out = np.empty(t.shape + (3,), F)
    for k in range(3):
        out[..., k] = np.interp(t, pos, cols[:, k])
    return np.clip(ok2lin(out), 0, None).astype(F)


def mix(a, b, t):
    t = np.asarray(t, F)
    if t.ndim == 2:
        t = t[..., None]
    return a + (b - a) * t


def ss(e0, e1, x):
    t = np.clip((x - e0) / (e1 - e0), 0, 1)
    return t * t * (3 - 2 * t)


# ---------------------------------------------------------------- fields

_ys, _xs = np.mgrid[0:H, 0:W].astype(F)
X = (_xs + 0.5) / H  # 0..1.6
Y = (_ys + 0.5) / H  # 0..1
PX = 1.0 / H


def fill(col):
    return np.broadcast_to(np.asarray(col, F), (H, W, 3)).copy()


def value_noise(rng, scale, w=W, h=H, margin=0):
    """Smooth noise with features about `scale` (fraction of height) across."""
    cell = max(scale * H, 2.0)
    gw = int(math.ceil((w + 2 * margin) / cell)) + 4
    gh = int(math.ceil((h + 2 * margin) / cell)) + 4
    g = rng.random((gh, gw)).astype(F)
    im = Image.fromarray(g, "F").resize((int(gw * cell), int(gh * cell)), Image.Resampling.BICUBIC)
    a = np.asarray(im)
    ox = int(rng.integers(0, max(1, a.shape[1] - (w + 2 * margin) - int(cell))) + cell)
    oy = int(rng.integers(0, max(1, a.shape[0] - (h + 2 * margin) - int(cell))) + cell)
    return a[oy : oy + h + 2 * margin, ox : ox + w + 2 * margin].astype(F)


def fbm(rng, scale, octaves=5, gain=0.5, lac=2.0, margin=0, w=W, h=H):
    out = np.zeros((h + 2 * margin, w + 2 * margin), F)
    amp, tot, s = 1.0, 0.0, scale
    for _ in range(octaves):
        out += amp * (value_noise(rng, s, w, h, margin) - 0.5)
        tot += amp
        amp *= gain
        s /= lac
    return out / tot * 1.6 + 0.5


def stretched(rng, sx, sy, octaves=4):
    """Noise stretched along x (sx, sy: feature sizes as fractions of height)."""
    k = sx / sy
    n = fbm(rng, sy, octaves, w=int(W / k) + 8, h=H)
    im = Image.fromarray(n, "F").resize((int(n.shape[1] * k), H), Image.Resampling.BICUBIC)
    return np.asarray(im)[:, :W].astype(F)


def sample(img, x, y):
    """Bilinear sample of img (h, w[, c]) at pixel coordinates x, y (clamped)."""
    h, w = img.shape[:2]
    x = np.clip(x, 0, w - 1.001)
    y = np.clip(y, 0, h - 1.001)
    x0 = x.astype(np.int32)
    y0 = y.astype(np.int32)
    fx = (x - x0).astype(F)
    fy = (y - y0).astype(F)
    if img.ndim == 3:
        fx = fx[..., None]
        fy = fy[..., None]
    a = img[y0, x0]
    b = img[y0, x0 + 1]
    c = img[y0 + 1, x0]
    d = img[y0 + 1, x0 + 1]
    return (a * (1 - fx) + b * fx) * (1 - fy) + (c * (1 - fx) + d * fx) * fy


def blur(a, s):
    """Gaussian blur, sigma in pixels, via FFT with reflected edges."""
    if s <= 0.01:
        return a
    p = min(int(3 * s) + 1, a.shape[0] - 1, a.shape[1] - 1)
    pad = ((p, p), (p, p)) + (((0, 0),) if a.ndim == 3 else ())
    ap = np.pad(a, pad, mode="reflect")
    fy = np.fft.fftfreq(ap.shape[0]).astype(F)
    fx = np.fft.rfftfreq(ap.shape[1]).astype(F)
    g = np.exp(-2 * (np.pi * s) ** 2 * (fy[:, None] ** 2 + fx[None, :] ** 2)).astype(F)
    if a.ndim == 3:
        g = g[..., None]
    out = np.fft.irfft2(np.fft.rfft2(ap, axes=(0, 1)) * g, s=ap.shape[:2], axes=(0, 1))
    return out[p:-p, p:-p].astype(F)


def noise1d(rng, n, scale, octaves=5, gain=0.5, ridged=False):
    """1D fbm over n samples (x from 0 to n/H), features `scale` across."""
    xs = np.arange(n, dtype=F) / H
    out = np.zeros(n, F)
    amp, tot, s = 1.0, 0.0, scale
    for _ in range(octaves):
        k = int((n / H) / s) + 4
        pts = rng.random(k).astype(F)
        t = xs / s + rng.random()
        i = t.astype(np.int32)
        f = t - i
        f = f * f * f * (f * (f * 6 - 15) + 10)
        v = pts[i] * (1 - f) + pts[np.minimum(i + 1, k - 1)] * f
        if ridged:
            v = 1 - np.abs(v * 2 - 1)
        out += amp * v
        tot += amp
        amp *= gain
        s /= 2
    return out / tot


def shift(a, dy, dx):
    """Move an image by whole pixels, repeating the edge instead of wrapping around."""
    dy, dx = int(dy), int(dx)
    h, w = a.shape[:2]
    ys = np.clip(np.arange(h) - dy, 0, h - 1)
    xs = np.clip(np.arange(w) - dx, 0, w - 1)
    return a[ys][:, xs]


def cover(d):
    """Antialiased coverage from a signed distance in height units (negative inside)."""
    return np.clip(0.5 - d / PX, 0, 1).astype(F)


def glow(cx, cy, r, sx=1.0):
    d2 = ((X - cx) / sx) ** 2 + (Y - cy) ** 2
    return np.exp(-d2 / (r * r)).astype(F)


def add(img, col, amt):
    return img + np.asarray(col, F) * np.asarray(amt, F)[..., None]


def over(img, col, alpha):
    a = np.asarray(alpha, F)[..., None]
    return img * (1 - a) + np.asarray(col, F) * a


def vignette(img, k=0.35, cx=0.5, cy=0.5):
    d2 = ((X / A - cx) * 1.0) ** 2 + (Y - cy) ** 2
    return img * (1 - k * d2 * 1.6)[..., None]


def stars(rng, n, bright=1.0, mask=None, big=0.004, tint=True):
    """A starfield: mostly tiny points, a few with soft glow."""
    img = np.zeros((H, W, 3), F)
    xs = rng.random(n) * W
    ys = rng.random(n) * H
    mag = rng.random(n) ** 7 * bright + 0.03 * bright
    if mask is not None:
        mag *= sample(mask, xs, ys)
    temps = rng.random(n)
    cols = np.where(temps[:, None] < 0.2, hx("#FFC9A0"), np.where(temps[:, None] > 0.85, hx("#BFD8FF"), hx("#FFF4E6"))) if tint else np.ones((n, 3), F)
    xi = np.clip(xs.astype(int), 0, W - 1)
    yi = np.clip(ys.astype(int), 0, H - 1)
    np.add.at(img, (yi, xi), cols * mag[:, None] * 2.2)
    out = blur(img, 0.6)
    nb = int(n * big)
    if nb:
        idx = np.argsort(-mag)[:nb]
        g = np.zeros((H, W, 3), F)
        np.add.at(g, (yi[idx], xi[idx]), cols[idx] * mag[idx, None] * 60)
        out += blur(g, 4.0) + blur(g, 1.4) * 0.08
    return out


def finish(lin, rng, grain=0.010, path=None):
    """Tone, grain and dither to sRGB bytes; returns a PIL image."""
    lin = np.clip(lin, 0, None)
    # Soft shoulder so highlights roll off instead of clipping.
    lin = np.where(lin > 0.8, 0.8 + (1 - np.exp(-(lin - 0.8) * 5)) * 0.2, lin)
    s = l2s(lin)
    lum = s.mean(axis=2, keepdims=True)
    g = rng.standard_normal((H, W, 1)).astype(F) * grain * (0.55 + 0.9 * lum * (1 - lum) * 2)
    s = s + g
    s = s + (rng.random((H, W, 3), dtype=F) - rng.random((H, W, 3), dtype=F)) / 255.0
    return Image.fromarray(np.clip(np.round(s * 255), 0, 255).astype(np.uint8), "RGB")


# ---------------------------------------------------------------- glass


def sd_circle(cx, cy, r):
    return np.hypot(X - cx, Y - cy) - r


def sd_box(cx, cy, hw, hh, r):
    qx = np.abs(X - cx) - hw + r
    qy = np.abs(Y - cy) - hh + r
    return np.hypot(np.maximum(qx, 0), np.maximum(qy, 0)) + np.minimum(np.maximum(qx, qy), 0) - r


def smin(a, b, k):
    h = np.clip(0.5 + 0.5 * (b - a) / k, 0, 1)
    return b * (1 - h) + a * h - k * h * (1 - h)


def bevel_height(d, bevel):
    """Round-edged slab from a signed distance: 0 outside, rising to 1 inside."""
    t = np.clip(-d / bevel, 0, 1)
    return np.sqrt(np.maximum(1 - (1 - t) ** 2, 0)).astype(F)


def glass(bg, d, height, strength=60.0, chroma=0.06, tint=None, tint_amt=0.0, light=(-0.45, -0.75), shadow=0.28, rim=0.5, spec=1.0, magnify=0.0, center=None, frost=0.0):
    """Clear glass over bg: refraction from the height field's slope, dispersion, rim light, highlight, contact shadow."""
    gy, gx = np.gradient(height)
    k = H * 0.05
    nx, ny = -gx * k, -gy * k
    nz = np.ones_like(nx)
    ln = np.sqrt(nx * nx + ny * ny + nz * nz)
    nx, ny, nz = nx / ln, ny / ln, nz / ln
    dx = -nx * strength
    dy = -ny * strength
    if magnify and center is not None:
        dx -= (X - center[0]) * H * magnify
        dy -= (Y - center[1]) * H * magnify
    src = blur(bg, frost) if frost else bg
    if chroma:
        r = sample(src[..., 0], _xs + dx * (1 - chroma), _ys + dy * (1 - chroma))
        g = sample(src[..., 1], _xs + dx, _ys + dy)
        b = sample(src[..., 2], _xs + dx * (1 + chroma), _ys + dy * (1 + chroma))
        refr = np.stack([r, g, b], axis=-1)
    else:
        refr = sample(src, _xs + dx, _ys + dy)
    if tint is not None:
        refr = mix(refr, refr * np.asarray(tint, F) * 1.6, tint_amt)
    lx, ly = light
    lz = 0.6
    ll = math.sqrt(lx * lx + ly * ly + lz * lz)
    hxv, hyv, hzv = lx / ll, ly / ll, lz / ll + 1
    hl = math.sqrt(hxv * hxv + hyv * hyv + hzv * hzv)
    ndh = np.clip(nx * hxv / hl + ny * hyv / hl + nz * hzv / hl, 0, 1)
    fres = (1 - nz) ** 2
    lit = np.clip(nx * lx / ll + ny * ly / ll, -1, 1)
    col = refr * (1 - 0.15 * fres)[..., None]
    col = add(col, hx("#FFF8EC"), fres * rim * (0.35 + 0.65 * np.clip(lit, 0, 1)))
    col = add(col, hx("#FFFDF7"), (ndh**120) * 2.2 * spec + (ndh**18) * 0.12 * spec)
    inside = cover(d)
    # Contact shadow and a little caustic light on the far side.
    m = inside
    sh = blur(m, 22) * shadow
    shifted = shift(sh, -ly * 18, -lx * 18)
    base = bg * (1 - shifted)[..., None]
    caus = shift(blur(m * (1 - ss(0.0, 0.6, height)), 10), -ly * 30, -lx * 30)
    base = base + bg * (caus * 0.25)[..., None]
    return mix(base, col, inside)


# ---------------------------------------------------------------- abstract


def silk(rng, bg_top, bg_bot, ribbons, sheen="#FFF1E2", n=5):
    img = ramp(Y + 0.15 * X / A, [(0, bg_top), (1.2, bg_bot)])
    img = add(img, hx(ribbons[0]), glow(1.2, 0.15, 0.5) * 0.15)
    xs = X[0]
    for i in range(n):
        ph = rng.random() * 6.28
        base = 0.15 + i * (0.8 / n) + rng.uniform(-0.05, 0.05)
        amp = rng.uniform(0.07, 0.16)
        fr = rng.uniform(1.6, 3.0)
        yc = base + amp * np.sin(xs * fr + ph) + 0.4 * amp * np.sin(xs * fr * 2.3 + ph * 1.7) + (xs - 0.8) * rng.uniform(-0.15, 0.15)
        wd = rng.uniform(0.05, 0.11) * (1 + 0.45 * np.sin(xs * fr * 0.7 + ph * 2.1))
        slope = np.gradient(yc) * H
        cosk = 1 / np.sqrt(1 + slope**2)
        v = (Y - yc[None, :]) / wd[None, :]
        dist = (np.abs(Y - yc[None, :]) - wd[None, :]) * cosk[None, :]
        a = cover(dist)
        # Shadow on what's behind.
        sh = blur(cover(dist - 0.01), 26)
        img = img * (1 - 0.42 * shift(sh, 20, 0))[..., None]
        c1, c2 = ribbons[i % len(ribbons)], ribbons[(i + 1) % len(ribbons)]
        col = ramp(np.clip(xs / A + 0.15 * np.sin(ph), 0, 1)[None, :] * np.ones((H, 1), F), [(0, c1), (1, c2)])
        twist = 0.55 * np.sin(xs * fr * 1.3 + ph * 0.5)
        shade = 0.55 + 0.45 * np.cos(np.pi * 0.5 * (v - twist[None, :]))
        hi = np.exp(-(((v - twist[None, :] * 0.8 + 0.35) / 0.18) ** 2))
        lowedge = ss(0.6, 1.0, v)
        col = col * (shade - 0.25 * lowedge)[..., None]
        col = add(col, hx(sheen), hi * 0.45)
        img = mix(img, col, a)
    return vignette(img, 0.25)


def marble(rng, stops, scale=0.55, warp=0.35, oct=3):
    m = 260
    n1 = fbm(rng, scale, oct, margin=m)
    n2 = fbm(rng, scale, oct, margin=m)
    n3 = fbm(rng, scale * 0.8, oct, margin=m)
    n4 = fbm(rng, scale * 0.8, oct, margin=m)
    qx = sample(n1, _xs + m, _ys + m)
    qy = sample(n2, _xs + m, _ys + m)
    rx = sample(n3, _xs + m + (qx - 0.5) * warp * H, _ys + m + (qy - 0.5) * warp * H)
    ry = sample(n4, _xs + m + (qy - 0.5) * warp * H, _ys + m + (qx - 0.5) * warp * H)
    t = sample(n1, _xs + m + (rx - 0.5) * warp * 1.6 * H, _ys + m + (ry - 0.5) * warp * 1.6 * H)
    t = ss(0.15, 0.85, blur(t, 2))
    img = ramp(t, stops)
    shade = (blur(rx, 4) - 0.5) * 0.35
    img = img * (1 + shade)[..., None]
    return vignette(img, 0.2)


def paper_arcs(rng, cols, cx=-0.15, cy=1.2, r0=1.55, step=0.13, light=(0.6, -0.8)):
    img = fill(hx(cols[0]))
    paper = (fbm(rng, 0.02, 3) - 0.5) * 0.04 + 1
    n = len(cols) - 1
    for i in range(n):
        r = r0 - i * step * (1 + 0.15 * math.sin(i * 1.7))
        d = np.hypot(X - cx, Y - cy) - r
        # Shadow cast by this disc onto the one behind it.
        sh = blur(cover(d), 16 + i * 2)
        sh = shift(sh, light[1] * -14, light[0] * -14)
        img = img * (1 - 0.35 * sh)[..., None]
        col = hx(cols[i + 1])
        rim = np.exp(np.minimum(d / 0.015, 0))
        ang = (X - cx) * light[0] + (Y - cy) * light[1]
        lit = np.clip(ang / max(r, 0.1), -1, 1)
        layer = fill(col) * (1 + 0.1 * lit + 0.06 * np.clip(rim, 0, 1) * lit)[..., None]
        img = mix(img, layer, cover(d))
    return img * paper[..., None]


def chrome(rng, env, tint, scale=0.6):
    m = 360
    n1 = sample(fbm(rng, scale, 2, margin=m), _xs + m, _ys + m)
    n2 = sample(fbm(rng, scale, 2, margin=m), _xs + m, _ys + m)
    hgt = sample(fbm(rng, scale * 0.9, 3, gain=0.4, margin=m), _xs + m + (n1 - 0.5) * 0.5 * H, _ys + m + (n2 - 0.5) * 0.5 * H)
    hgt = blur(hgt, 10)
    gy, gx = np.gradient(hgt)
    k = H * 0.35
    nx, ny, nz = -gx * k, -gy * k, np.ones_like(gx)
    ln = np.sqrt(nx * nx + ny * ny + nz * nz)
    nx, ny, nz = nx / ln, ny / ln, nz / ln
    # Reflect the view ray and look the result up in a studio-like gradient.
    ry = 2 * nz * ny
    rx = 2 * nz * nx
    t = np.clip(0.5 + ry * 0.55 + rx * 0.2, 0, 1)
    img = ramp(t, env)
    img = img * mix(np.ones(3, F), hx(tint), 0.35 * (1 - nz))
    return vignette(img, 0.3)


def orbs(rng, base, blobs, grain_warp=True):
    img = fill(hx(base))
    m = 120
    wx = fbm(rng, 0.5, 3, margin=m)
    wy = fbm(rng, 0.5, 3, margin=m)
    ox = (sample(wx, _xs + m, _ys + m) - 0.5) * 0.25
    oy = (sample(wy, _xs + m, _ys + m) - 0.5) * 0.25
    for cx, cy, r, c, amt in blobs:
        d2 = ((X + ox - cx) ** 2 + (Y + oy - cy) ** 2) / (r * r)
        img = add(img, hx(c), np.exp(-d2) * amt)
    return img


def contours(rng, bg_stops, line, n=26, scale=0.7):
    hgt = fbm(rng, scale, 5, gain=0.45)
    hgt = blur(hgt, 3)
    img = ramp(Y * 0.8 + hgt * 0.4, bg_stops)
    v = hgt * n
    f = np.abs(v - np.round(v))
    gy, gx = np.gradient(v)
    gw = np.sqrt(gx * gx + gy * gy) + 1e-4
    major = (np.round(v).astype(int) % 5 == 0).astype(F)
    lw = 0.6 + major * 0.7
    a = np.clip(1 - (f / gw - lw * 0.5) / 1.0, 0, 1) * (0.32 + 0.4 * major)
    img = over(img, hx(line), a)
    img = add(img, hx(line), glow(1.25, 0.2, 0.45) * 0.05)
    return vignette(img, 0.35)


# ---------------------------------------------------------------- glass scenes


def stripes_bg(cols, angle=0.35, width=0.13, soft=0.05, x0=0.0):
    u = (X * math.cos(angle) + Y * math.sin(angle)) / width + x0
    i = np.floor(u).astype(int)
    f = u - i
    c = np.stack([hx(cc) for cc in cols])
    a = c[i % len(cols)]
    b = c[(i + 1) % len(cols)]
    return mix(a, b, ss(1 - soft / width, 1.0, f))


def grid_bg(base, line, cell=0.06, lw=1.2):
    img = fill(hx(base))
    gx = np.abs(((X / cell) % 1) - 0.5) * cell * H
    gy = np.abs(((Y / cell) % 1) - 0.5) * cell * H
    a = np.clip(lw - (cell * H * 0.5 - np.maximum(gx, gy)) + 0.5, 0, 1)
    return over(img, hx(line), a * 0.55)


# ---------------------------------------------------------------- landscapes


def sky(stops, sun=None, sun_col="#FFE7C2", sun_r=0.03, glow_r=0.35, glow_amt=0.9):
    img = ramp(Y, stops)
    if sun:
        sx, sy = sun
        img = add(img, hx(sun_col), glow(sx, sy, glow_r) * glow_amt * 0.5 + glow(sx, sy, glow_r * 0.35) * glow_amt * 0.6)
        img = mix(img, hx("#FFF6E8") * 1.4, cover(np.hypot(X - sx, Y - sy) - sun_r))
    return img


def smooth1d(a, s):
    k = np.exp(-0.5 * (np.arange(-3 * s, 3 * s + 1) / s) ** 2)
    k /= k.sum()
    p = np.pad(a, (3 * s, 3 * s), mode="edge")
    return np.convolve(p, k, mode="valid").astype(F)


def ridge_layer(img, top, col, haze, fog=0.0, fog_depth=0.25, shade=None):
    d = (top[None, :] - Y)  # positive above the ridge line
    a = cover(d)
    layer = fill(hx(col)) if isinstance(col, str) else col
    if shade is not None:
        layer = layer * shade[..., None]
    if fog:
        # Mist pools in the valleys: measured from a smoothed ridge line, so it never streaks.
        f = ss(0.0, fog_depth, Y - smooth1d(top, 60)[None, :]) * fog
        layer = mix(layer, hx(haze), f)
    return mix(img, layer, a)


def trees(rng, base, density=0.012, hmin=0.02, hmax=0.06, slope=3.0):
    """A tree line: pointed crowns over a base ridge (both in height units, per column)."""
    out = base.copy()
    xs = np.arange(W) / H
    x = 0.0
    while x < A + 0.05:
        hgt = rng.uniform(hmin, hmax)
        w = hgt / slope
        prof = base[min(int(x * H), W - 1)] - hgt + np.abs(xs - x) * slope * (1 + 0.6 * np.abs(np.sin((xs - x) * 900)))  # jagged crowns
        prof = np.where(np.abs(xs - x) < w * 1.2, prof, 9)
        out = np.minimum(out, prof)
        x += rng.uniform(0.3, 1.0) * density + w * 0.6
    return out


def water(img, horizon, rng, tint, dark=0.55, ripple=10.0):
    """Mirror everything above the horizon into the water below it."""
    hy = horizon * H
    wob = (stretched(rng, 0.25, 0.006, 3) - 0.5) * ripple
    ry = 2 * hy - _ys
    ry = ry + (_ys - hy) * 0.04 * (stretched(rng, 0.3, 0.004, 2) - 0.5)
    refl = sample(img, _xs + wob, ry)
    refl = blur(refl, 1.2)
    depth = np.clip((_ys - hy) / (H - hy), 0, 1)
    refl = mix(refl * dark, hx(tint), depth * 0.45)
    return mix(img, refl, (_ys > hy).astype(F))


# ---------------------------------------------------------------- cities


def skyline(rng, base, hmin, hmax, wmin, wmax, tower=0.12, spire=0.15):
    """Per-column building tops (height units) and building index; columns are whole pixels."""
    tops = np.full(W, 9.0, F)
    ids = np.full(W, -1, np.int32)
    starts = []
    heights = []
    x = int(rng.integers(-wmax, 0))
    i = 0
    while x < W:
        w = int(rng.integers(wmin, wmax))
        h = rng.uniform(hmin, hmax) * (1.0 + (rng.random() < tower) * rng.uniform(0.6, 1.4))
        a, b = max(x, 0), min(x + w, W)
        if b > a:
            tops[a:b] = base - h
            ids[a:b] = i
            # Setbacks and spires.
            if rng.random() < 0.35 and w > 20:
                inset = int(w * rng.uniform(0.15, 0.3))
                tops[a + inset : b - inset] = base - h - rng.uniform(0.01, 0.04)
            if rng.random() < spire:
                c = (a + b) // 2
                tops[max(c - 1, 0) : c + 1] = base - h - rng.uniform(0.03, 0.08)
        starts.append(x)
        heights.append(h)
        x += w + int(rng.integers(0, 3)) * (rng.random() < 0.3)
        i += 1
    return tops, ids, np.array(starts), np.array(heights)


def city_layer(img, rng, tops, ids, starts, col, win_col, lit=0.25, cw=9, ch=13, ww=4, wh=6, haze=None, fog=0.0, fog_depth=0.3, glow_amt=1.0):
    a = cover(tops[None, :] - Y)
    layer = fill(hx(col))
    if fog and haze:
        layer = mix(layer, hx(haze), ss(0, fog_depth, Y - tops[None, :]) * fog)
    # Windows: a grid per building, some lit.
    b = ids[None, :]
    lx = _xs.astype(np.int32) - starts[np.maximum(ids, 0)][None, :]
    ly = ((Y - tops[None, :]) * H).astype(np.int32)
    colw = lx // cw
    roww = ly // ch
    inwin = ((lx % cw) >= 3) & ((lx % cw) < 3 + ww) & ((ly % ch) >= 4) & ((ly % ch) < 4 + wh) & (b >= 0) & (ly > 6)
    hsh = (colw * 73856093 ^ roww * 19349663 ^ (b + 7) * 83492791) & 1023
    blit = (rng.random(len(starts) + 1)[np.maximum(b, 0)] * 0.9 + 0.1) * lit * 2
    on = inwin & ((hsh / 1023.0) < blit)
    warm = ((hsh * 7) & 3) / 3.0
    wc = mix(hx(win_col), hx("#FFE3B0"), warm * 0.5)
    level = (0.55 + 0.45 * ((hsh * 13) & 7) / 7.0) * glow_amt
    layer = mix(layer, wc * level[..., None], on.astype(F) * a)
    return mix(img, layer, a)


# ---------------------------------------------------------------- space


def nebula(rng, stops, scale=0.7, warp=0.3, density=1.0, mask=None, hue=None):
    m = 200
    n2full = fbm(rng, scale, 6, margin=m)
    n1 = sample(fbm(rng, scale, 6, margin=m), _xs + m, _ys + m)
    n2 = sample(n2full, _xs + m, _ys + m)
    t = sample(fbm(rng, scale * 0.7, 7, gain=0.55, margin=m), _xs + m + (n1 - 0.5) * warp * H, _ys + m + (n2 - 0.5) * warp * H)
    dens = ss(0.42, 0.98, t) * density
    if mask is not None:
        dens = dens * mask
    # Colour follows the gas density, or a separate smooth field (hue) so two gases sit side by side.
    col = ramp(np.clip(t * 1.2 - 0.1, 0, 1) if hue is None else ss(0.3, 0.7, blur(n1, 30)) * 0.85 + t * 0.15, stops)
    dust = ss(0.45, 0.75, sample(n2full, _xs + m + 40, _ys + m - 30))
    return col * (dens * (1 - 0.6 * dust))[..., None], dens


def sphere(cx, cy, r):
    dx, dy = (X - cx) / r, (Y - cy) / r
    rr = dx * dx + dy * dy
    nz = np.sqrt(np.clip(1 - rr, 0, 1))
    return dx, dy, nz, np.hypot(X - cx, Y - cy) - r


# ================================================================ the set


def scene_palettes():
    src = open(os.path.join(ROOT, "src", "lib", "scenes.ts"), encoding="utf8").read()
    out = {}
    for m in re.finditer(r'id: "(\w+)",\s*name: "([^"]+)",[\s\S]*?wall: \[([\s\S]*?)\]', src):
        sid, name, wall = m.group(1), m.group(2), m.group(3)
        cols = re.findall(r'"(#[0-9A-Fa-f]{6})"', wall)
        if sid != "desktop" and len(cols) == 8:
            out[sid] = (name, cols)
    return out


def P_abstract(i, rng):
    if i == 0:
        return "Silk", silk(rng, "#2B1219", "#5A1F24", ["#E8774E", "#F2B37A", "#C9475A", "#F6D2A6"], n=5)
    if i == 1:
        return "Terracotta flow", marble(rng, [(0, "#2A1A14"), (0.25, "#7A3B22"), (0.45, "#C8693F"), (0.62, "#E7B47C"), (0.8, "#F3E5CC"), (1, "#A9B08E")], scale=0.9, warp=0.55, oct=2)
    if i == 2:
        return "Paper suns", paper_arcs(rng, ["#E9E1D0", "#D7C9AE", "#C9A27A", "#B8714E", "#8E4B3A", "#5B3A33", "#2F2A27"], cx=1.45, cy=1.25, r0=1.12, step=0.14, light=(-0.6, -0.8))
    if i == 3:
        return "Copper flow", chrome(rng, [(0, "#0C1414"), (0.32, "#17302E"), (0.5, "#C77D4A"), (0.56, "#F6D6B0"), (0.62, "#9C5A36"), (0.8, "#1F3B39"), (1, "#7FB3A6")], "#D08A55")
    if i == 4:
        return "Ember", orbs(rng, "#0E1210", [(0.35, 0.8, 0.45, "#E8622F", 0.9), (1.2, 0.25, 0.5, "#2C8F79", 0.6), (0.9, 0.95, 0.3, "#F0B34A", 0.45), (0.2, 0.1, 0.3, "#1F5F55", 0.4)])
    return "Contours", contours(rng, [(0, "#0F2420"), (0.6, "#14342E"), (1.2, "#0A1513")], "#E8D9B8")


def P_glass(i, rng):
    if i == 0:
        bg = stripes_bg(["#F2D9C0", "#E9A37C", "#D9654A", "#8C2F3A", "#E9C58F", "#F6E9D6"], angle=1.2, width=0.16, soft=0.09)
        bg = blur(bg, 6)
        # An organic pebble on the right, not a pill: a pill shape reads as a UI pane.
        d = smin(sd_circle(1.16, 0.47, 0.21), sd_circle(1.34, 0.63, 0.12), 0.13)
        return "Pebble", glass(bg, d, bevel_height(d, 0.1), strength=150, chroma=0.08, magnify=0.04, center=(1.2, 0.52))
    if i == 1:
        bg = orbs(rng, "#0F1716", [(0.3, 0.3, 0.45, "#2BA38A", 0.9), (1.3, 0.75, 0.5, "#E57B3A", 0.9), (0.9, 0.1, 0.3, "#F2C46B", 0.5)])
        d = smin(smin(sd_circle(0.62, 0.52, 0.2), sd_circle(0.92, 0.42, 0.15), 0.12), sd_circle(1.05, 0.7, 0.1), 0.1)
        return "Drops", glass(bg, d, bevel_height(d, 0.12), strength=130, chroma=0.07, shadow=0.35)
    if i == 2:
        bg = grid_bg("#EDE6D8", "#A89C86", cell=0.055)
        bg = mix(bg, hx("#E0673E"), glow(1.12, 0.66, 0.2) * 0.75)
        bg = mix(bg, hx("#2E8C7A"), glow(0.58, 0.3, 0.16) * 0.6)
        # In the right third: a glass shape mid-screen sits behind the hero card and reads as UI.
        d = sd_circle(1.22, 0.48, 0.24)
        hgt = np.sqrt(np.clip(1 - (np.hypot(X - 1.22, Y - 0.48) / 0.24) ** 2, 0, 1))
        return "Lens", glass(bg, d, hgt, strength=90, chroma=0.05, magnify=0.25, center=(1.22, 0.48), shadow=0.22)
    if i == 3:
        bg = ramp(Y, [(0, "#0B1311"), (1, "#152420")])
        bg = add(bg, hx("#F07A3A"), glow(1.1, 0.75, 0.35) * 0.9)
        bg = add(bg, hx("#F5C37A"), glow(0.45, 0.25, 0.2) * 0.5)
        d = np.abs(np.hypot((X - 1.2) * 1.0, Y - 0.5) - 0.22) - 0.065
        return "Ring", glass(bg, d, bevel_height(d, 0.075), strength=110, chroma=0.08, shadow=0.4)
    if i == 4:
        bg = orbs(rng, "#1A1210", [(0.4, 0.45, 0.3, "#F06A43", 1.1), (0.85, 0.75, 0.26, "#F4C152", 0.9), (1.25, 0.3, 0.3, "#2A9C8A", 0.9), (1.4, 0.9, 0.2, "#D94C64", 0.6)])
        x0, x1 = 0.55, A + 0.1
        u = ((X - x0) / 0.045) % 1
        flutes = np.sqrt(np.clip(1 - (2 * u - 1) ** 2, 0, 1))
        d = sd_box((x0 + x1) / 2, 0.5, (x1 - x0) / 2, 0.62, 0.0)
        hgt = flutes * cover(d)
        return "Fluted", glass(bg, d, hgt * 0.5, strength=90, chroma=0.04, shadow=0.0, rim=0.25, spec=0.6)
    bg = ramp(Y + X * 0.1, [(0, "#CDBDA2"), (1.1, "#9C8466")])
    # Window light falling across the desk, in soft slats.
    u = (X * 0.8 + Y * 0.6) / 0.16
    slats = blur(ss(0.18, 0.32, np.abs((u % 1) - 0.5)), 5) * glow(0.45, 0.3, 0.7, sx=1.5)
    bg = add(bg, hx("#FFE9C4"), slats * 0.6)
    stones = [(0.3, 0.32, 0.12, 0.08), (0.62, 0.62, 0.16, 0.1), (1.05, 0.38, 0.1, 0.07), (1.3, 0.78, 0.13, 0.09), (0.95, 0.88, 0.07, 0.05)]
    img = bg
    for k, (cx, cy, hw, hh) in enumerate(stones):
        d = sd_box(cx, cy, hw, hh, min(hw, hh) * 0.95)
        img = glass(img, d, bevel_height(d, hh * 0.9), strength=70, chroma=0.05, shadow=0.3)
    return "Window light", img


def P_nature(i, rng):
    xs = W
    if i == 0:
        img = sky([(0, "#8FA6BE"), (0.45, "#D9C6B6"), (0.62, "#F2D2AE")], sun=(1.12, 0.47), sun_r=0.022, glow_r=0.4)
        layers = [("#A9B2C2", 0.5, 0.09), ("#8794A9", 0.56, 0.1), ("#66758E", 0.64, 0.1), ("#465570", 0.74, 0.12), ("#2C3850", 0.86, 0.12), ("#171F30", 0.97, 0.1)]
        for k, (c, base, amp) in enumerate(layers):
            top = base - amp * noise1d(rng, xs, 0.35 - k * 0.04, 6, 0.5, ridged=True)
            img = ridge_layer(img, top, c, "#D3C6BE", fog=max(0.75 - k * 0.12, 0.1), fog_depth=0.14)
        return "Alpine dawn", vignette(img, 0.2)
    if i == 1:
        img = sky([(0, "#E9B98C"), (0.5, "#F4D7B0"), (0.62, "#F7E3C6")], sun=(0.35, 0.5), sun_r=0.025, glow_r=0.45, glow_amt=0.7)
        dunes = [("#E2A46F", 0.6), ("#D38A55", 0.68), ("#C2713F", 0.78), ("#A8552E", 0.9)]
        for k, (c, base) in enumerate(dunes):
            n = noise1d(rng, xs, 0.45, 3, 0.35)
            top = base - 0.05 - 0.14 * n
            slope = np.gradient(smooth1d(top, 24)) * H
            lit = ss(-0.1, 0.2, -slope)
            depth = ss(0.0, 0.22, Y - top[None, :])
            # The shadow side's edge runs down and away from the crest, not straight down.
            litd = np.interp(_xs - (Y - top[None, :]) * H * 1.4, np.arange(W, dtype=F), lit)
            shade = 0.62 + 0.55 * litd * (1 - depth) + 0.16 * depth
            img = ridge_layer(img, top, c, "#F2D3AE", fog=0.4 - k * 0.1, fog_depth=0.3, shade=shade)
        return "Dunes", vignette(img, 0.22)
    if i == 2:
        img = sky([(0, "#B9C9C6"), (0.6, "#DCE2DA")])
        layers = [("#93ABA6", 0.42), ("#6F8F88", 0.52), ("#4D6F68", 0.63), ("#2F4F4A", 0.76), ("#16302C", 0.92)]
        for k, (c, base) in enumerate(layers):
            ridge = base - 0.08 * noise1d(rng, xs, 0.5, 4)
            top = trees(rng, ridge, density=0.012 + k * 0.004, hmin=0.02 + k * 0.012, hmax=0.05 + k * 0.02, slope=2.4)
            img = ridge_layer(img, top, c, "#D6DED7", fog=0.85 - k * 0.12, fog_depth=0.16)
        return "Pine mist", img
    if i == 3:
        img = sky([(0, "#3E4C66"), (0.35, "#B7757A"), (0.6, "#F0A66E")], sun=(0.55, 0.6), sun_col="#FFB979", sun_r=0.0, glow_r=0.35, glow_amt=0.8)
        layers = [("#6B5868", 0.56, 0.12), ("#4B3E52", 0.6, 0.1), ("#2C263A", 0.63, 0.07)]
        for k, (c, base, amp) in enumerate(layers):
            top = base - amp * noise1d(rng, xs, 0.4, 6, 0.5, ridged=True)
            img = ridge_layer(img, top, c, "#C98B7E", fog=0.55 - k * 0.15, fog_depth=0.08)
        img = water(img, 0.63, rng, "#2A2536", dark=0.75, ripple=7)
        return "Still lake", vignette(img, 0.25)
    if i == 4:
        hz = 0.56
        img = sky([(0, "#5D8BA8"), (0.4, "#B9CED6"), (0.56, "#F1E2C8")], sun=(0.95, 0.42), sun_r=0.026, glow_r=0.5, glow_amt=0.7)
        clouds = stretched(rng, 0.6, 0.03, 4)
        img = mix(img, hx("#F6EEE2"), ss(0.55, 0.85, clouds) * (Y < hz) * 0.55 * ss(0.1, 0.4, Y))
        sea = ramp(np.clip((Y - hz) / (1 - hz), 0, 1), [(0, "#7FA2B0"), (0.3, "#3E6E83"), (1, "#173847")])
        streak = stretched(rng, 0.35, 0.004, 3)
        sea = sea * (0.9 + 0.2 * streak)[..., None]
        path = np.exp(-(((X - 0.95) / (0.05 + 0.35 * (Y - hz))) ** 2))
        glit = ss(0.62, 0.8, stretched(rng, 0.03, 0.002, 2)) * path * ss(0, 0.05, Y - hz)
        sea = add(sea, hx("#FFF1D8"), glit * 1.6 + path * 0.12)
        img = mix(img, sea, cover(hz - Y))
        return "Open sea", img
    img = ramp(Y, [(0, "#040A10"), (0.55, "#0B2230"), (0.82, "#1B4552")])
    img += stars(rng, 2600, 0.9, big=0.003)
    curve = 0.36 + 0.1 * np.sin(X[0] * 2.2 + 1.0) + 0.04 * np.sin(X[0] * 5.1)
    rr = np.asarray(Image.fromarray(fbm(rng, 0.01, 3, w=W, h=8), "F").resize((W, H), Image.Resampling.BICUBIC))
    up = np.clip(curve[None, :] - Y, 0, None)
    folds = np.asarray(Image.fromarray(fbm(rng, 0.12, 3, w=W, h=8), "F").resize((W, H), Image.Resampling.BICUBIC))
    band = np.where(Y > curve[None, :], np.exp(-((Y - curve[None, :]) / 0.025) ** 2), np.exp(-up / 0.18)) * (0.55 + 0.6 * ss(0.3, 0.85, rr)) * (0.25 + 0.75 * ss(0.2, 0.8, folds))
    hue = np.clip(up / 0.35, 0, 1)
    col = ramp(hue, [(0, "#6AF5B0"), (0.45, "#2BC5A3"), (0.8, "#1E6F7A"), (1, "#C9708C")])
    img = img + col * (band * 0.7 * (0.6 + 0.6 * np.sin(X * 3 + 1.3) ** 2))[..., None]
    for k, (c, base) in enumerate([("#081620", 0.8), ("#03080C", 0.9)]):
        top = base - 0.08 * noise1d(rng, xs, 0.5, 5)
        img = ridge_layer(img, top, c, "#16384A", fog=0.0)
        img = add(img, hx("#6AF5B0"), np.exp(-np.abs(Y - top[None, :]) / 0.003) * 0.12 * (Y > top[None, :]))
    return "Aurora", img


def P_cities(i, rng):
    if i == 0:
        img = sky([(0, "#2E4A5C"), (0.4, "#C9826E"), (0.7, "#F3B17C")], sun=(1.2, 0.68), sun_r=0.0, glow_r=0.45, glow_amt=0.7)
        for k, (c, base, hmin, hmax, wmin, wmax, lit) in enumerate([("#8C6A72", 0.78, 0.08, 0.2, 18, 50, 0.05), ("#4D4556", 0.86, 0.1, 0.28, 24, 70, 0.12), ("#1E2230", 1.0, 0.12, 0.38, 30, 90, 0.2)]):
            tops, ids, st, _ = skyline(rng, base, hmin, hmax, wmin, wmax)
            img = city_layer(img, rng, tops, ids, st, c, "#FFC98A", lit=lit, haze="#D59A84", fog=0.6 - k * 0.2, fog_depth=0.35, glow_amt=0.7 + k * 0.3)
        return "Dusk skyline", vignette(img, 0.2)
    if i == 1:
        hz = 0.68
        img = sky([(0, "#060A12"), (0.4, "#11202E"), (0.68, "#3A4F5C")])
        img = add(img, hx("#E39A5C"), glow(0.9, hz, 0.22, sx=3.5) * 0.35)
        img += stars(rng, 500, 0.3, big=0)
        for k, (c, hmin, hmax, wmin, wmax, lit) in enumerate([("#1E2C3A", 0.08, 0.22, 16, 40, 0.05), ("#121C28", 0.06, 0.3, 22, 60, 0.08), ("#070C14", 0.04, 0.18, 30, 80, 0.1)]):
            tops, ids, st, _ = skyline(rng, hz, hmin, hmax, wmin, wmax, tower=0.18)
            img = city_layer(img, rng, tops, ids, st, c, "#FFCE85", lit=lit, cw=7 + k, ch=10 + k, ww=3, wh=4 + k, haze="#33475A", fog=0.45 - k * 0.12, fog_depth=0.2)
        img = water(img, hz, rng, "#060B12", dark=0.7, ripple=12)
        below = (_ys > hz * H)[..., None]
        # Long vertical smears of light on the water.
        img = np.where(below, blur(img, 1.5) * 0.6 + shift(blur(img, 6), 14, 0) * 0.5, img)
        return "Harbour at night", img
    if i == 2:
        img = sky([(0, "#8FA3A6"), (0.7, "#D3D8D2")])
        for k, (c, base, hmin, hmax, wmin, wmax) in enumerate([("#A7B4B2", 0.95, 0.4, 0.7, 30, 70), ("#7E918F", 1.0, 0.45, 0.8, 34, 80), ("#55696A", 1.05, 0.5, 0.9, 40, 90)]):
            tops, ids, st, _ = skyline(rng, base, hmin, hmax, wmin, wmax, tower=0.3, spire=0.3)
            img = city_layer(img, rng, tops, ids, st, c, "#E7D3A8", lit=0.0, haze="#D6DBD5", fog=0.95 - k * 0.15, fog_depth=0.45)
        fogb = fbm(rng, 0.4, 4)
        img = mix(img, hx("#DCE0DA"), ss(0.45, 1.0, Y) * (0.5 + 0.4 * fogb))
        return "Fog towers", img
    if i == 3:
        img = sky([(0, "#C77E58"), (0.5, "#F0B07A"), (0.8, "#F9DDB4")], sun=(0.72, 0.62), sun_col="#FFD8A0", sun_r=0.07, glow_r=0.35, glow_amt=1.0)
        for k, (c, base, hmin, hmax, wmin, wmax) in enumerate([("#B9785C", 0.84, 0.1, 0.24, 20, 60), ("#7A4936", 0.92, 0.12, 0.3, 26, 80), ("#3A241D", 1.02, 0.12, 0.34, 34, 90)]):
            tops, ids, st, _ = skyline(rng, base, hmin, hmax, wmin, wmax)
            img = city_layer(img, rng, tops, ids, st, c, "#FFD59A", lit=0.03, haze="#F0B98A", fog=0.6 - k * 0.2, fog_depth=0.3)
        return "Sunrise", img
    if i == 4:
        hz = 0.7
        img = sky([(0, "#24465A"), (0.45, "#A97F7D"), (0.7, "#F1B98D")], sun=(0.25, 0.66), sun_r=0.0, glow_r=0.35, glow_amt=0.8)
        tops, ids, st, _ = skyline(rng, hz, 0.03, 0.1, 14, 40)
        img = city_layer(img, rng, tops, ids, st, "#6C5A66", "#FFD9A0", lit=0.08, haze="#C89A8D", fog=0.5, fog_depth=0.1)
        # Suspension bridge.
        deck = hz - 0.04
        t1, t2 = 0.45, 1.25
        top_y = hz - 0.38
        sil = hx("#1C2230")
        for tx in (t1, t2):
            img = mix(img, sil, cover(np.maximum(np.abs(X - tx) - 0.009, np.maximum(top_y - Y, Y - hz))))
            img = mix(img, sil, cover(np.maximum(np.abs(X - tx) - 0.016, np.abs(Y - (top_y + 0.12)) - 0.006)))
        span = t2 - t1
        u = (X - t1) / span
        cable = deck - 0.012 - (top_y - deck + 0.012) * -1 * (4 * (u - 0.5) ** 2)
        cable = np.where((u >= 0) & (u <= 1), cable, np.where(u < 0, top_y + (deck - top_y) * np.clip(-u * span / 0.45, 0, 1), top_y + (deck - top_y) * np.clip((u - 1) * span / 0.35, 0, 1)))
        img = mix(img, sil, cover(np.abs(Y - cable) - 0.0018))
        hang = (np.abs(((X - t1) / 0.022) % 1 - 0.5) < (0.9 / (0.022 * H)) * 0.5) & (Y > cable) & (Y < deck)
        img = mix(img, sil, hang.astype(F) * 0.7)
        img = mix(img, sil, cover(np.abs(Y - deck) - 0.006))
        lights = (np.abs(((X - t1) / 0.03) % 1 - 0.5) < 0.04) & (np.abs(Y - (deck - 0.009)) < 0.0018)
        img = add(img, hx("#FFD08A"), blur(lights.astype(F), 1.5) * 3)
        img = water(img, hz, rng, "#1D2A38", dark=0.7, ripple=10)
        return "Bridge at dusk", img
    img = ramp(Y, [(0, "#0A161B"), (0.55, "#2A5056"), (0.85, "#416B69")])
    for k, (c, base, hmin, hmax, wmin, wmax, lit) in enumerate([("#132A31", 0.8, 0.15, 0.4, 20, 50, 0.03), ("#061014", 0.92, 0.15, 0.45, 28, 70, 0.05)]):
        tops, ids, st, _ = skyline(rng, base, hmin, hmax, wmin, wmax, tower=0.25)
        img = city_layer(img, rng, tops, ids, st, c, "#F7C27A", lit=lit, cw=8, ch=11, ww=4, wh=5, haze="#1D3A40", fog=0.5, fog_depth=0.3)
    # Street glow and soft bokeh.
    img = add(img, hx("#2FB8A6"), glow(0.4, 1.0, 0.25, sx=2) * 0.25)
    img = add(img, hx("#F39A4C"), glow(1.2, 1.0, 0.22, sx=2) * 0.3)
    bok = np.zeros((H, W, 3), F)
    for _ in range(26):
        cx, cy, r = rng.uniform(0, A), rng.uniform(0.82, 1.05), rng.uniform(0.012, 0.035)
        c = hx(["#F7C27A", "#2FB8A6", "#F3E3C3", "#E8704A"][int(rng.integers(0, 4))])
        bok = add(bok, c, cover(np.hypot(X - cx, Y - cy) - r) * rng.uniform(0.15, 0.4))
    img = img + blur(bok, 3)
    rain = stretched(rng, 0.002, 0.08, 2)
    rx = np.asarray(Image.fromarray(fbm(rng, 0.002, 2, w=W + 400, h=40), "F").resize((W + 400, H), Image.Resampling.BICUBIC))
    rain = sample(rx, _xs + _ys * 0.18, _ys)
    img = add(img, hx("#CFE3E6"), ss(0.74, 0.9, rain) * 0.025)
    return "Rain at night", img


def P_space(i, rng):
    if i == 0:
        img = fill(hx("#04060A"))
        neb, dens = nebula(rng, [(0, "#1E9C93"), (0.35, "#3BB7A6"), (0.55, "#8FA88A"), (0.72, "#E07A45"), (1, "#F4B676")], scale=0.8, warp=0.35, hue=True)
        img = img + neb * 0.6 + hx("#FFE8CC") * (ss(0.75, 1.0, dens) * 0.12)[..., None]
        img += stars(rng, 3000, 0.9, big=0.004)
        return "Nebula", img
    if i == 1:
        img = fill(hx("#03050A"))
        img += stars(rng, 2200, 0.8)
        cx, cy, r = 0.8, 1.95, 1.25
        dx, dy, nz, d = sphere(cx, cy, r)
        # Cloud bands follow the planet's latitude, so they curve with it.
        lat = (np.arcsin(np.clip(dy, -1, 1)) / np.pi + 0.5).astype(F)
        prof = noise1d(rng, 4096, 0.05 * 4096 / H, 5, 0.55)
        turb = (fbm(rng, 0.25, 4) - 0.5) * 0.012
        bands = np.interp((lat + turb) * 4095 * 1.0, np.arange(4096), prof)
        bands = ss(0.25, 0.75, bands)
        surf = ramp(bands, [(0, "#24414F"), (0.45, "#4C7480"), (0.75, "#A99C80"), (1, "#D9C9A6")])
        light = np.clip(dx * -0.3 + dy * -0.95 + nz * 0.1, 0, 1)
        planet = surf * (light**0.8)[..., None]
        img = mix(img, planet, cover(d))
        atm = np.exp(-np.abs(d) / 0.012) * np.clip(dx * -0.3 + dy * -0.95 + 0.3, 0, 1)
        img = add(img, hx("#7FD3E8"), atm * 0.9 + np.exp(-np.clip(d, 0, None) / 0.06) * (d > 0) * 0.15 * np.clip(-dy, 0, 1))
        return "Planet rise", img
    if i == 2:
        img = ramp(Y, [(0, "#05070C"), (1, "#0A0D14")])
        ang = -0.55
        dist = (X - 0.8) * math.sin(ang) + (Y - 0.5) * math.cos(ang)
        band = np.exp(-(dist / 0.18) ** 2)
        neb, _ = nebula(rng, [(0, "#3A2A20"), (0.5, "#C7A27A"), (1, "#FFF0D8")], scale=0.5, warp=0.4)
        img = img + neb * band[..., None] * 0.7 + hx("#E8D2B0") * (band * 0.12)[..., None]
        dust = ss(0.5, 0.75, fbm(rng, 0.25, 6)) * np.exp(-(dist / 0.07) ** 2)
        img = img * (1 - 0.8 * dust)[..., None]
        img += stars(rng, 9000, 0.6, mask=0.25 + band * 1.5, big=0.0015)
        return "Milky Way", img
    if i == 3:
        img = fill(hx("#030305"))
        img += stars(rng, 1200, 0.6)
        cx, cy, r = 0.8, 0.5, 0.2
        rr = np.hypot(X - cx, Y - cy)
        th = np.arctan2(Y - cy, X - cx)
        streak = np.asarray(Image.fromarray(fbm(rng, 0.05, 4, w=W, h=8), "F").resize((W, 40), Image.Resampling.BICUBIC))[20]
        idx = ((th + np.pi) / (2 * np.pi) * (W - 1)).astype(int)
        s = 0.5 * (streak[idx] + streak[::-1][idx])  # continuous all the way round
        cor = np.exp(-(rr - r) / (0.03 + 0.1 * s**2)) * (rr > r)
        img = add(img, hx("#FFE6C2"), cor * 1.1)
        img = add(img, hx("#F2A066"), np.exp(-(rr - r) / 0.2) * (rr > r) * 0.08)
        img = add(img, hx("#FF7A55"), np.exp(-np.abs(rr - r) / 0.0025) * 0.5)
        img = mix(img, hx("#020203"), cover(rr - r))
        return "Eclipse", img
    if i == 4:
        img = fill(hx("#04060A"))
        img += stars(rng, 2000, 0.7)
        cx, cy, r = 0.85, 0.55, 0.22
        tilt = 0.22
        rot = -0.35
        u = (X - cx) * math.cos(rot) + (Y - cy) * math.sin(rot)
        v = (-(X - cx) * math.sin(rot) + (Y - cy) * math.cos(rot)) / tilt
        rr = np.hypot(u, v)
        rb = np.interp(rr, np.linspace(1.25 * r, 2.3 * r, 400), noise1d(rng, 400, 0.02 * H / 400 * 4, 5))
        ring = ((rr > 1.3 * r) & (rr < 2.25 * r)).astype(F) * (0.25 + 0.75 * rb) * ss(1.3 * r, 1.36 * r, rr) * (1 - ss(2.15 * r, 2.25 * r, rr))
        ring_col = ramp(rb, [(0, "#6E5A48"), (1, "#E6D2B2")])
        dx, dy, nz, d = sphere(cx, cy, r)
        lit = np.clip(dx * -0.75 + dy * -0.35 + nz * 0.55, 0, 1)
        bands = np.asarray(Image.fromarray(fbm(rng, 0.03, 4, w=8, h=H), "F").resize((W, H), Image.Resampling.BICUBIC))
        bb = sample(bands, _xs * 0 + 4, np.clip((cy * H + ((Y - cy) * math.cos(rot) - (X - cx) * math.sin(rot)) * H), 0, H - 2))
        surf = ramp(bb, [(0, "#8C6A4A"), (0.5, "#D9B98E"), (1, "#F2E1C2")])
        planet = surf * (lit**0.9)[..., None]
        # Ring shadow on the planet.
        sh_v = v + 0.0
        planet = planet * (1 - 0.6 * ((np.abs(-(X - cx) * math.sin(rot) + (Y - cy) * math.cos(rot) - 0.035) < 0.02)).astype(F) * (d < 0))[..., None]
        back = (v < 0)
        img = add(img, ring_col, ring * back * 0.9)
        img = mix(img, planet, cover(d))
        img = add(img, hx("#F2D9B0"), np.exp(-np.abs(d) / 0.006) * lit * 0.4)
        front = (v >= 0)
        img = mix(img, ring_col * 0.9, ring * front)
        return "Ringed planet", img
    img = ramp(Y + X * 0.2, [(0, "#05060B"), (1.2, "#0B0E18")])
    img += stars(rng, 1600, 0.6)
    gal = np.zeros((H, W, 3), F)
    for _ in range(140):
        cx, cy = rng.uniform(0, A), rng.uniform(0, 1)
        r = rng.uniform(0.0015, 0.008) * (1 + 3 * (rng.random() < 0.04))
        e = rng.uniform(0.25, 1)
        th = rng.uniform(0, math.pi)
        u = (X - cx) * math.cos(th) + (Y - cy) * math.sin(th)
        v = (-(X - cx) * math.sin(th) + (Y - cy) * math.cos(th)) / e
        c = hx(["#FFD9A8", "#C9DBFF", "#FFF0E0", "#F4B38A"][int(rng.integers(0, 4))])
        gal = add(gal, c, np.exp(-(u * u + v * v) / (r * r)) * rng.uniform(0.3, 1.0))
    img = img + gal
    neb, _ = nebula(rng, [(0, "#0D2A33"), (1, "#2F6E73")], scale=0.9, warp=0.3, density=0.35)
    return "Deep field", img + neb


def P_minimal(i, rng):
    if i == 0:
        img = ramp(Y, [(0, "#C9D3D1"), (0.6, "#ECE3D3"), (0.62, "#E3D3BB"), (1, "#C9B59A")])
        img = add(img, hx("#FFF4E2"), np.exp(-np.abs(Y - 0.61) / 0.012) * 0.35)
        return "Horizon", img
    if i == 1:
        img = ramp(Y, [(0, "#EFE6D6"), (0.65, "#E6D6BE")])
        sun = np.hypot(X - 0.8, Y - 0.56) - 0.17
        img = mix(img, ramp(Y, [(0.39, "#E88A55"), (0.7, "#C9503A")]), cover(sun))
        sea_y = 0.66
        sea = ramp(Y, [(sea_y, "#2F4442"), (1, "#1D2B2A")])
        # The sun's reflection: short broken strokes that narrow towards the viewer.
        row = np.floor((Y - sea_y) / 0.014)
        jitter = np.sin(row * 12.9898) * 43758.5453 % 1
        half = 0.15 * (1 - (Y - sea_y) * 2.2) * (0.55 + 0.45 * jitter)
        stroke = (np.abs(X - 0.8 - (jitter - 0.5) * 0.04) < half) & (((Y - sea_y) / 0.014) % 1 < 0.4) & (Y > sea_y + 0.008)
        sea = mix(sea, hx("#D4643F"), blur(stroke.astype(F), 1.0) * 0.55 * (1 - ss(sea_y, sea_y + 0.3, Y)))
        img = mix(img, sea, cover(sea_y - Y))
        return "Setting sun", img
    if i == 2:
        img = fill(hx("#EDE4D8"))
        for cx, cy, r, c, amt in [(0.3, 0.32, 0.42, "#E2A792", 0.55), (1.25, 0.72, 0.5, "#9DB8A6", 0.6), (0.95, 0.15, 0.32, "#EFC991", 0.5), (0.5, 0.95, 0.3, "#C9B8D0", 0.3)]:
            img = mix(img, hx(c), glow(cx, cy, r) * amt)
        return "Morning fog", img
    if i == 3:
        img = ramp(Y + X * 0.3, [(0, "#2A2A2B"), (1.3, "#121213")])
        beam = np.exp(-(((X * 0.7 - Y * 0.7) - 0.05) / 0.25) ** 2) * ss(1.2, 0.0, Y + X * 0.3)
        img = add(img, hx("#E9DCC8"), beam * 0.08)
        return "Graphite", img
    if i == 4:
        img = ramp(Y, [(0, "#F1E9DC"), (1, "#E7DCCB")])
        cols = ["#C9573C", "#E39A55", "#E9C77E", "#8FAE9A", "#4E7A78", "#2E4A55"]
        cx, cy = 0.8, 1.02
        r = np.hypot(X - cx, Y - cy)
        for k, c in enumerate(cols):
            r0 = 0.62 - k * 0.075
            band = cover(np.abs(r - r0) - 0.03)
            img = mix(img, hx(c), band)
        return "Arcs", img
    img = ramp(Y, [(0, "#C9D2C0"), (1, "#B7C2AE")])
    wave = 0.58 + 0.07 * np.sin(X[0] * 2.4 + 0.6) + 0.025 * np.sin(X[0] * 5.3)
    sh = blur(cover(wave[None, :] - 0.005 - Y), 14)
    img = img * (1 - 0.22 * sh)[..., None]
    img = mix(img, ramp(Y, [(0.45, "#7E937D"), (1, "#5E7462")]), cover(wave[None, :] - Y))
    return "Sage wave", img


def P_scene(sid, i, rng):
    name, c = scene_palettes()[sid]
    top, bot, b1, b2, b3, r1, r2, hi = c
    dark = sum(int(top[k : k + 2], 16) for k in (1, 3, 5)) < 300
    if i == 0:
        img = silk(rng, top, bot, [r1, b1, r2, b3], sheen=hi, n=4)
        return f"{name} ribbons", img
    if i == 1:
        # Glass drops over the Scene's own ribbons, softened, so the bend shows. They sit
        # in the right third: a capsule mid-screen read as a stray UI pane behind the
        # hero card, so nothing here may look like a panel, a pill or a card.
        bg = blur(silk(np.random.default_rng(rng.integers(1 << 30)), top, bot, [r1, b1, r2, b3], sheen=hi, n=4), 4)
        d = smin(smin(sd_circle(1.25, 0.44, 0.15), sd_circle(1.42, 0.64, 0.085), 0.09), sd_circle(1.1, 0.68, 0.055), 0.07)
        return f"{name} glass", glass(bg, d, bevel_height(d, 0.09), strength=130, chroma=0.07, magnify=0.03, center=(1.25, 0.46), shadow=0.35 if dark else 0.22)
    img = ramp(Y, [(0, top), (1, bot)])
    img = add(img, hx(hi), glow(1.15, 0.3, 0.35) * (0.08 if dark else 0.35))
    for k, col in enumerate([b2, r1, b1, r2]):
        base = 0.45 + k * 0.14
        wave = base + 0.06 * np.sin(X[0] * (1.8 + k * 0.35) + k * 1.9 + rng.random()) + 0.02 * np.sin(X[0] * 4.3 + k)
        sh = blur(cover(wave[None, :] - 0.006 - Y), 16)
        img = img * (1 - (0.3 if dark else 0.2) * sh)[..., None]
        layer = fill(hx(col)) * (1 - 0.18 * ss(0, 0.3, Y - wave[None, :]))[..., None]
        # A thin lit rim along each crest.
        layer = add(layer, hx(hi), np.exp(-np.clip(Y - wave[None, :], 0, None) / 0.004) * (0.12 if dark else 0.2))
        img = mix(img, layer, cover(wave[None, :] - Y))
    return f"{name} waves", vignette(img, 0.2)


CATEGORIES = ["abstract", "glass", "nature", "cities", "space", "minimal"]
SCENE_IDS = ["focus", "game", "stream", "chill", "night", "code", "create"]
COUNT = 6
SCENE_VARIANTS = 3


def job(cat: str, i: int):
    seed = 1000 + (CATEGORIES + SCENE_IDS).index(cat) * 100 + i
    rng = np.random.default_rng(seed)
    if cat in SCENE_IDS:
        name, img = P_scene(cat, i, rng)
    else:
        name, img = {"abstract": P_abstract, "glass": P_glass, "nature": P_nature, "cities": P_cities, "space": P_space, "minimal": P_minimal}[cat](i, rng)
    grain = 0.011
    im = finish(img, np.random.default_rng(seed + 7), grain)
    d = os.path.join(OUT, cat)
    os.makedirs(d, exist_ok=True)
    base = f"{i + 1:02d}"
    im.save(os.path.join(d, f"{base}.webp"), "WEBP", quality=86, method=6)
    thumb = im.resize((TW, TH), Image.Resampling.LANCZOS)
    thumb.save(os.path.join(d, f"{base}-thumb.webp"), "WEBP", quality=80, method=6)
    # Light or dark overall, so the site can pick the text colour for glass on top of it.
    luma = float((np.asarray(thumb, F) / 255 @ np.array([0.2126, 0.7152, 0.0722], F)).mean())
    return cat, i, {"name": name, "tone": "dark" if luma < 0.5 else "light"}


def main():
    args = sys.argv[1:]
    jobs = []
    for cat in CATEGORIES + SCENE_IDS:
        n = SCENE_VARIANTS if cat in SCENE_IDS else COUNT
        for i in range(n):
            jobs.append((cat, i))
    if args:
        keep = []
        for a in args:
            cat, _, idx = a.partition(":")
            keep += [j for j in jobs if j[0] == cat and (not idx or j[1] == int(idx) - 1)]
        jobs = keep
    names = {}
    mpath = os.path.join(OUT, "manifest.json")
    if os.path.exists(mpath):
        names = json.load(open(mpath))
    serial = os.environ.get("SERIAL")
    with ProcessPoolExecutor(max_workers=os.cpu_count() or 2) as ex:
        results = map(job, *zip(*jobs)) if serial else ex.map(job, *zip(*jobs))
        for cat, i, name in results:
            print(f"{cat}/{i + 1:02d} {name['name']} ({name['tone']})", flush=True)
            lst = names.setdefault(cat, [])
            while len(lst) <= i:
                lst.append("")
            lst[i] = name
    ordered = {c: names[c] for c in CATEGORIES + SCENE_IDS if c in names}
    with open(mpath, "w") as f:
        json.dump(ordered, f, indent=2)
        f.write("\n")


if __name__ == "__main__":
    main()
