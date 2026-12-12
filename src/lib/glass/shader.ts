/**
 * The desktop's glass, in two passes per frame (round 9 freeze fix):
 *
 * 1. WALL_FRAG paints the wallpaper (the Scene's texture or its painted
 *    landscape/abstract, crossfading between two Scenes) into an offscreen
 *    texture the size of the canvas.
 * 2. FRAG draws that texture to the canvas and every glass pane on top of it.
 *    Because the wallpaper is a texture, the glass can refract it for real:
 *    each glass pixel looks it up at a displaced position, with a small
 *    per-channel split at the rim.
 *
 * Why two passes: shader compilers inline every call and unroll every loop.
 * With the wallpaper computed inside the glass shader, it was inlined once for
 * the background and again for each pane and colour tap (about 50 copies), and
 * D3D on Windows took tens of seconds to compile that on a first visit, with
 * the page blocked. Now the wallpaper is compiled twice (two Scenes) and the
 * glass shader only reads a texture (headless SwiftShader: 8.1s to 0.7s).
 *
 * Coordinates: everything is in viewport CSS pixels, y down.
 */

/* Round 25c: 8. The hero desk has the Glass switch, the hero card, the Island and up to three
   widgets, and the Scenes hint is a pane again: the 7th pane was never drawn (no glass at all
   under the hint, 4.2:1 over Focus's stone). The loop stops at uCount, so unused slots cost nothing. */
export const MAX_RECTS = 8;

export const VERT = /* glsl */ `
attribute vec2 aPos;
void main() { gl_Position = vec4(aPos, 0.0, 1.0); }
`;

const COMMON = /* glsl */ `
precision highp float;

uniform vec2 uCanvasPx;     // canvas size in device px
uniform vec2 uOrigin;       // canvas top-left, viewport css px
uniform float uPx;          // device px per canvas css px
uniform float uCanvasScale; // visual scale applied to the canvas element
uniform vec4 uDesk;         // desktop visual rect: x, y, w, h (viewport css px)
uniform float uDeskScale;
uniform float uDeskRadius;
uniform float uMaskOutside; // 1: transparent outside the desktop (dock canvas)

/** This pixel, in viewport css px. */
vec2 viewportPos() {
  vec2 fc = vec2(gl_FragCoord.x, uCanvasPx.y - gl_FragCoord.y);
  return uOrigin + fc / uPx * uCanvasScale;
}

float hash(vec2 p) {
  p = fract(p * vec2(123.34, 456.21));
  p += dot(p, p + 45.32);
  return fract(p.x * p.y);
}

float sdRoundRect(vec2 p, vec2 b, float r) {
  vec2 q = abs(p) - b + r;
  return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r;
}
`;

/** Pass 1: the wallpaper, into the offscreen texture. */
export const WALL_FRAG = COMMON + /* glsl */ `
uniform float uTime;
uniform float uMix;

uniform vec3 uColA[8];
uniform vec3 uColB[8];
uniform vec4 uLayA[4];
uniform vec4 uLayB[4];
uniform sampler2D uTexA;
uniform sampler2D uTexB;
uniform vec2 uTexInfoA;     // (has texture, image aspect)
uniform vec2 uTexInfoB;
uniform float uKindA;       // 1 = landscape, 0 = abstract
uniform float uKindB;

vec3 screen(vec3 a, vec3 b) { return 1.0 - (1.0 - a) * (1.0 - b); }

mat2 rot(float a) { float c = cos(a), s = sin(a); return mat2(c, -s, s, c); }

vec3 proc(vec2 uv, float aspect, vec3 c[8], vec4 L[4]) {
  float t = uTime * L[3].z;
  vec2 q = uv + 0.035 * vec2(sin(uv.y * 3.1 + t * 0.21), cos(uv.x * 2.3 - t * 0.17));

  vec3 col = mix(c[0], c[1], smoothstep(-0.1, 1.1, q.y + 0.06 * sin(q.x * 1.3 + t * 0.05)));

  vec2 bc = vec2(L[2].x * aspect, L[2].y);
  for (int i = 0; i < 3; i++) {
    float fi = float(i);
    vec2 o = vec2(
      cos(fi * 2.1 + L[2].w + t * 0.07 * (1.0 + fi * 0.3)),
      sin(fi * 1.7 + L[2].w * 1.3 + t * 0.05 * (1.0 + fi * 0.2))
    );
    vec2 bp = bc + o * L[2].z * vec2(aspect * 0.45, 0.45);
    float r = 0.34 + 0.13 * fi;
    vec2 dv = q - bp;
    float g = exp(-dot(dv, dv) / (r * r));
    col = screen(col, c[2 + i] * g * 0.82);
  }

  for (int k = 0; k < 2; k++) {
    vec4 R = L[k];
    float fk = float(k);
    vec2 rp = rot(R.x) * (q - vec2(aspect * 0.5, R.y));
    float wave = R.w * sin(rp.x * R.z + t * 0.23 + fk * 1.7)
               + R.w * 0.45 * sin(rp.x * R.z * 2.13 - t * 0.31 + fk);
    float w0 = k == 0 ? L[3].x : L[3].y;
    float wdt = w0 * (0.85 + 0.25 * sin(rp.x * 1.7 + t * 0.13 + fk * 2.0));
    float d = (rp.y - wave) / wdt;
    float band = exp(-d * d * 1.4);
    float shade = smoothstep(1.4, -1.0, d);
    vec3 rc = mix(c[5 + k] * 0.55, c[5 + k], shade);
    float crest = exp(-pow((d + 0.45) * 3.2, 2.0));
    rc += c[7] * crest * 0.5;
    col = mix(col, rc, band * 0.9);
    col = screen(col, c[5 + k] * exp(-d * d * 0.22) * 0.1);
  }

  vec2 vc = (uv - vec2(aspect * 0.5, 0.5)) / vec2(aspect, 1.0);
  col *= 1.0 - L[3].w * dot(vc, vc) * 1.4;
  return col;
}

// A scenic wallpaper: sky, sun haze, four ridges with atmospheric depth and
// a lake that mirrors them. c: sky top, horizon, ridges far..near (4), lake, sun.
vec3 land(vec2 p, float aspect, vec3 c[8], vec4 L[4], float t) {
  vec3 col = mix(c[0], c[1], smoothstep(0.0, 0.62, p.y));
  vec2 sp = vec2(L[2].x, L[2].y);
  vec2 dv = (p - sp) * vec2(aspect, 1.0);
  float sd = length(dv);
  col += c[7] * (exp(-sd * sd * 900.0) * 0.55 + exp(-sd * sd * 60.0) * 0.16 + exp(-sd * 4.0) * 0.1);
  float band = 0.5 + 0.5 * sin(p.x * 6.0 + t * 0.6 + sin(p.y * 11.0) * 1.3) * sin(p.y * 21.0 - p.x * 2.5 + t * 0.3);
  col = mix(col, c[7], smoothstep(0.62, 0.95, band) * (1.0 - smoothstep(0.05, 0.42, p.y)) * 0.22);
  for (int i = 0; i < 4; i++) {
    float fi = float(i);
    float base = 0.5 + fi * 0.055;
    float amp = 0.1 - fi * 0.014;
    float h = base - amp * (0.55 * sin(p.x * (3.1 + fi * 1.7) + fi * 1.3 + 0.4)
                          + 0.3 * sin(p.x * (7.3 + fi * 2.3) + fi * 0.7)
                          + 0.12 * sin(p.x * (19.0 + fi * 5.0) + fi));
    float e = smoothstep(h - 0.0015, h + 0.0015, p.y);
    vec3 rc = c[2 + i];
    // light catches the ridge top, haze settles at its foot
    rc = mix(rc, c[7], exp(-(p.y - h) * 60.0) * 0.18 * (1.0 - fi * 0.2));
    rc = mix(rc, c[1], (1.0 - smoothstep(h, h + 0.12, p.y)) * 0.12 * (3.0 - fi) / 3.0);
    col = mix(col, rc, e);
  }
  return col;
}

vec3 landscape(vec2 uv, float aspect, vec3 c[8], vec4 L[4]) {
  float t = uTime * L[3].z;
  vec2 p = vec2(uv.x / aspect, uv.y);
  float lake = 0.8;
  // Below the shore the lake mirrors the land: one land() lookup either way
  // (a second call site would double what the shader compiler has to inline).
  bool below = p.y >= lake;
  float ripple = below ? sin(p.y * 220.0 - t * 2.0 + sin(p.x * 30.0) * 2.0) * 0.0025 : 0.0;
  vec3 col = land(below ? vec2(p.x + ripple, 2.0 * lake - p.y) : p, aspect, c, L, t);
  if (below) {
    col = mix(col, c[6], 0.35 + (p.y - lake) * 1.2);
    col += c[7] * exp(-abs(p.x - L[2].x) * 9.0) * 0.06 * (1.0 - (p.y - lake) * 4.0);
  }
  vec2 vc = (uv - vec2(aspect * 0.5, 0.5)) / vec2(aspect, 1.0);
  col *= 1.0 - L[3].w * dot(vc, vc) * 1.4;
  return col;
}

vec2 coverUV(vec2 uv, float aspect, float ia) {
  vec2 s = vec2(uv.x / aspect, uv.y) - 0.5;
  if (aspect > ia) s.y *= ia / aspect; else s.x *= aspect / ia;
  return s + 0.5;
}

vec3 wallA(vec2 uv, float aspect) {
  if (uTexInfoA.x > 0.5) return texture2D(uTexA, coverUV(uv, aspect, uTexInfoA.y)).rgb;
  if (uKindA > 0.5) return landscape(uv, aspect, uColA, uLayA);
  return proc(uv, aspect, uColA, uLayA);
}
vec3 wallB(vec2 uv, float aspect) {
  if (uTexInfoB.x > 0.5) return texture2D(uTexB, coverUV(uv, aspect, uTexInfoB.y)).rgb;
  if (uKindB > 0.5) return landscape(uv, aspect, uColB, uLayB);
  return proc(uv, aspect, uColB, uLayB);
}

vec3 wall(vec2 vp) {
  vec2 w = (vp - uDesk.xy) / uDeskScale;
  float H = uDesk.w / uDeskScale;
  vec2 uv = w / H;
  float aspect = uDesk.z / uDesk.w;
  if (uMix <= 0.001) return wallA(uv, aspect);
  if (uMix >= 0.999) return wallB(uv, aspect);
  return mix(wallA(uv, aspect), wallB(uv, aspect), uMix);
}

void main() {
  gl_FragColor = vec4(wall(viewportPos()), 1.0);
}
`;

/** Pass 2: the wallpaper texture, and the glass panes over it. */
export const FRAG = COMMON + /* glsl */ `
uniform sampler2D uScene;   // pass 1's wallpaper, the canvas's size

uniform int uCount;
uniform vec4 uRect[${MAX_RECTS}];  // cx, cy, half w, half h
uniform vec4 uRectP[${MAX_RECTS}]; // radius, visual scale, tint amount, shadow
uniform float uRectA[${MAX_RECTS}]; // opacity: the pane fades with its content
uniform vec3 uTint;
uniform vec3 uAccent;
uniform vec2 uLight;
uniform float uStyle;       // 0 clear, 1 prism, 2 frost, 3 solid

/** The wallpaper at a viewport position (a lookup in pass 1's texture). */
vec3 wall(vec2 vp) {
  vec2 c = (vp - uOrigin) / uCanvasScale * uPx;
  return texture2D(uScene, vec2(c.x, uCanvasPx.y - c.y) / uCanvasPx).rgb;
}

void main() {
  vec2 vp = viewportPos();
  float aa = uCanvasScale / uPx;

  vec2 dc = uDesk.xy + uDesk.zw * 0.5;
  float dd = sdRoundRect(vp - dc, uDesk.zw * 0.5, uDeskRadius);
  float deskA = uMaskOutside > 0.5 ? 1.0 - smoothstep(-aa, aa, dd) : 1.0;

  // The desktop canvas paints the wallpaper. The dock canvas is a strip over
  // everything, so it only paints glass and shadows.
  vec4 outc = vec4(0.0);
  if (uMaskOutside < 0.5) outc = vec4(wall(vp), 1.0);

  float dither = (hash(gl_FragCoord.xy) - 0.5) / 255.0 * 1.6;

  // Panes, in two steps. The loop does the cheap part for every pane (its
  // contact shadow) and finds the topmost pane under this pixel; the glass
  // itself (refraction, tint, rim) is drawn once, after the loop, for that pane.
  // wall() then appears four times in the shader instead of once per pane
  // and tap: shader compilers inline and unroll everything, and the old
  // layout (wall() inside the pane loop) took D3D on Windows tens of seconds
  // to compile on a first visit, blocking the page.
  float hit = 0.0;
  float A = 1.0;
  vec4 R = vec4(0.0);
  vec4 P = vec4(0.0);
  vec2 rel = vec2(0.0);
  float rad = 0.0;
  float d = 1e5;
  for (int i = 0; i < ${MAX_RECTS}; i++) {
    if (i >= uCount) break;
    vec4 Ri = uRect[i];
    vec4 Pi = uRectP[i];
    float Ai = uRectA[i];
    vec2 reli = vp - Ri.xy;
    float radi = min(Pi.x, min(Ri.z, Ri.w));
    float di = sdRoundRect(reli, Ri.zw, radi);

    // Contact shadow, cast away from the light.
    if (Pi.w > 0.0 && di > -2.0) {
      float sd = sdRoundRect(reli - uLight * 6.0 * Pi.y, Ri.zw, radi);
      float s = (1.0 - smoothstep(-8.0 * Pi.y, 30.0 * Pi.y, sd)) * Pi.w * 0.8 * Ai;
      s *= smoothstep(-aa, aa * 2.0, di);
      outc.rgb *= 1.0 - s;
      outc.a = outc.a * (1.0 - s) + s;
    }

    // Later panes sit on top: the last one under this pixel is the one drawn.
    if (di <= aa) {
      hit = 1.0;
      A = Ai;
      R = Ri;
      P = Pi;
      rel = reli;
      rad = radi;
      d = di;
    }
  }

  if (hit > 0.5) {
    float sc = P.y;
    float cover = (1.0 - smoothstep(-aa, aa, d)) * A;
    float e = 0.75;
    vec2 g = vec2(
      sdRoundRect(rel + vec2(e, 0.0), R.zw, rad) - sdRoundRect(rel - vec2(e, 0.0), R.zw, rad),
      sdRoundRect(rel + vec2(0.0, e), R.zw, rad) - sdRoundRect(rel - vec2(0.0, e), R.zw, rad)
    );
    vec2 n = normalize(g + vec2(1e-5));
    bool clearish = uStyle < 1.5; // Clear and Prism
    // Large panes (the hero card): a thick slab (round 10, owner). A wider lens
    // band at the rim that visibly bends the wallpaper, a flat middle so the
    // text stays clean, a bright top-left edge and a darker bottom-right one.
    float big = smoothstep(110.0, 200.0, min(R.z, R.w) / max(sc, 0.001));
    // A wide, rounded bevel: the band where the glass bends light.
    float bevel = max(min(min(R.z, R.w), (clearish ? 26.0 : 20.0) * sc * mix(1.0, 2.6, big)), 1.0);
    float t = clamp(1.0 + d / bevel, 0.0, 1.0);
    // Circular edge profile: slope rises sharply at the rim.
    float prof = 1.0 - sqrt(max(1.0 - t * t, 0.0));

    float strength = bevel * 1.15 * mix(1.0, 1.1, big);
    float chroma = 0.05 * mix(1.0, 1.6, big);
    // Round 15 (hero legibility): the sign of the tint picks its tone per pane: a
    // positive amount is the Light tone base (#fbfaf7), negative the Dark one (#0e1014).
    float tintAmt = abs(P.z);
    vec3 tintCol = uStyle > 2.5 ? uTint : (P.z < 0.0 ? vec3(0.0549, 0.0627, 0.0784) : vec3(0.9843, 0.9804, 0.9686));
    if (uStyle > 0.5 && uStyle < 1.5) { chroma = 0.12; }
    if (uStyle > 1.5 && uStyle < 2.5) { strength *= 0.4; chroma = 0.02; tintAmt = min(tintAmt + 0.3, 0.9); }
    if (uStyle > 2.5) { strength *= 0.25; chroma = 0.0; tintAmt = 0.86; }

    // Edge refraction pulls the wallpaper in from the rim; the body adds a
    // very slight magnification, like a thick, flat lens.
    vec2 disp = -n * prof * strength - rel * mix(0.025, 0.01, big);
    if (uStyle > 1.5 && uStyle < 2.5) {
      disp += (vec2(hash(vp), hash(vp + 17.0)) - 0.5) * 16.0 * sc;
    }

    vec3 refr = uTint;
    float localDesk = 1.0;
    if (uMaskOutside > 0.5) {
      vec2 sp = vp + disp;
      float sdd = sdRoundRect(sp - dc, uDesk.zw * 0.5, uDeskRadius);
      localDesk = 1.0 - smoothstep(-2.0, 2.0, sdd);
    }
    if (localDesk > 0.0) {
      // Dispersion grows towards the rim (no split on Solid, where chroma is 0).
      float k = chroma * (0.35 + prof);
      refr = vec3(
        wall(vp + disp * (1.0 - k)).r,
        wall(vp + disp).g,
        wall(vp + disp * (1.0 + k)).b
      );
    }

    // Round 11 (owner): the slab's body is frosted, not milky. Under the text the
    // wallpaper is blurred (a 16-tap disc, golden-angle spiral), so its colours and
    // shapes clearly show through while its edges soften; the rim keeps its sharp
    // lens. Large panes only (the hero card), Clear and Prism only.
    if (big > 0.01 && clearish && localDesk > 0.0) {
      float br = 18.0 * sc;
      vec3 acc = refr;
      for (int k = 0; k < 16; k++) {
        float fk = float(k);
        float ang = fk * 2.39996;
        float r = br * sqrt((fk + 0.5) / 16.0);
        acc += wall(vp + disp + vec2(cos(ang), sin(ang)) * r);
      }
      vec3 frosted = acc / 17.0;
      float inner = big * (1.0 - smoothstep(0.5, 0.88, t));
      refr = mix(refr, frosted, inner);
    }

    vec3 col = mix(refr, tintCol, tintAmt);
    if (uStyle > 1.5 && uStyle < 2.5) col = mix(col * 1.03 + 0.012, vec3(0.95, 0.94, 0.92), 0.1);

    float facing = dot(n, -uLight);
    // Only the outermost pixel or two catch light, so no thick inner rim.
    float rim = pow(t, 26.0);
    float spec = pow(max(facing, 0.0), 3.0) * pow(t, 10.0);
    float far = pow(max(-facing, 0.0), 2.0) * pow(t, 5.0);
    // Glass is thicker where it curves: a faint shadow band inside the rim
    // makes the edge readable even over a flat part of the wallpaper.
    float body = smoothstep(0.25, 0.8, t) * (1.0 - smoothstep(0.86, 1.0, t));
    vec3 hiCol = vec3(0.985, 0.975, 0.955);
    if (uStyle > 0.5 && uStyle < 1.5) hiCol = mix(hiCol, uAccent, 0.55);
    col *= 1.0 - body * (clearish ? 0.035 : 0.02);
    // A crisp edge highlight, a little stronger on large panes.
    col += hiCol * (rim * mix(0.12, 0.2, big) + spec * 0.14);
    // The slab's thickness: light from the top left catches the top and left
    // rim; the bottom and right rim fall into shade (large panes mostly).
    vec2 tl = normalize(vec2(-0.55, -1.0));
    float edge = pow(t, 14.0);
    float band = smoothstep(0.62, 1.0, t);
    float lit = clamp(dot(n, tl), 0.0, 1.0);
    float shade = clamp(dot(n, -tl), 0.0, 1.0);
    col += hiCol * lit * (edge * mix(0.12, 0.6, big) + band * mix(0.0, 0.1, big));
    col *= 1.0 - shade * (edge * mix(0.05, 0.3, big) + band * mix(0.0, 0.12, big));
    col *= 1.0 - far * 0.07;
    // Soft specular wash from the light side, kept faint on clear glass.
    float wash = clamp(dot(-rel / max(R.zw, vec2(1.0)), uLight) * 0.5 + 0.5, 0.0, 1.0);
    col += vec3(clearish ? 0.008 : 0.022) * wash * wash * (uStyle > 2.5 ? 0.4 : 1.0);

    float ga = mix(clamp(tintAmt * 0.55 + 0.1 + rim * 0.3 + spec * 0.3, 0.0, 1.0), 1.0, localDesk * deskA);
    if (uMaskOutside < 0.5) ga = 1.0;
    vec4 gp = vec4(col * ga, ga);
    outc = outc * (1.0 - cover) + gp * cover;
  }

  outc.rgb += dither * outc.a;
  gl_FragColor = outc;
}
`;
