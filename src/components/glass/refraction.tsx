"use client";

import { useEffect, useId, useRef, useState, useSyncExternalStore, type CSSProperties, type RefObject } from "react";
import { debugFlag } from "@/lib/debugFlags";

/**
 * True refraction of whatever sits behind the dock (wallpaper, windows, page
 * content), using an SVG displacement map as a backdrop filter.
 *
 * The map encodes a rounded-rect bevel: near the edge, each pixel samples the
 * backdrop from further inside, like light bent by a thick, curved rim. The
 * edge highlight comes from the CSS hairline, not from extra filter passes.
 *
 * Backdrop SVG filters are expensive in Chromium, so this is guarded:
 * - one displacement pass, applied to the dock's own box only;
 * - the caller turns it off while the page scrolls or the dock animates;
 * - a frame-time probe after it first turns on: if the first 30 frames
 *   average over 20ms (or one frame takes over 250ms), it stays off for the
 *   rest of the session and the CSS blur glass is used instead;
 * - ?norefract=1 (or ?safe=1) turns it off.
 * Only Chromium renders SVG filters in backdrop-filter; other browsers always
 * get the CSS blur.
 */

let supported: boolean | null = null;
function detect(): boolean {
  if (supported !== null) return supported;
  if (typeof navigator === "undefined") return false;
  const nav = navigator as Navigator & { userAgentData?: { brands?: { brand: string }[] } };
  const brands = nav.userAgentData?.brands?.map((b) => b.brand).join(" ") ?? "";
  // userAgentData is missing on insecure pages, so fall back to the UA string.
  const chromium = /Chromium|Google Chrome|Microsoft Edge/.test(brands) || /\b(Chrome|Chromium|Edg)\//.test(navigator.userAgent);
  supported = chromium && CSS.supports("backdrop-filter", "url(#x)") && !debugFlag("norefract");
  return supported;
}

/* ---------- Frame-time probe ---------- */

const SLOW_KEY = "kd-refract-slow";
let slow: boolean | null = null;
let probing = false;
const slowListeners = new Set<() => void>();

function isSlow() {
  if (slow === null) {
    try {
      slow = sessionStorage.getItem(SLOW_KEY) === "1";
    } catch {
      slow = false;
    }
  }
  return slow;
}

function markSlow(reason: string) {
  slow = true;
  try {
    sessionStorage.setItem(SLOW_KEY, "1");
  } catch {
    // storage blocked: still off for this page view
  }
  console.info(`[kaleo] dock refraction off for this session (${reason})`);
  slowListeners.forEach((fn) => fn());
}

/** Measures 30 frames once refraction is on, after the page settles. */
function probe() {
  if (probing || isSlow()) return;
  probing = true;
  window.setTimeout(() => {
    const times: number[] = [];
    let last = performance.now();
    const step = (t: number) => {
      const dt = t - last;
      last = t;
      if (document.hidden) {
        // A hidden tab doesn't paint: start over when it comes back.
        probing = false;
        return;
      }
      if (times.length && dt > 250) return markSlow(`one frame took ${Math.round(dt)}ms`);
      times.push(dt);
      if (times.length <= 30) requestAnimationFrame(step);
      else {
        const avg = times.slice(1).reduce((a, b) => a + b, 0) / (times.length - 1);
        if (avg > 20) markSlow(`frames averaged ${avg.toFixed(1)}ms`);
      }
    };
    requestAnimationFrame((t) => {
      last = t;
      requestAnimationFrame(step);
    });
  }, 1200);
}

function useSlow() {
  return useSyncExternalStore(
    (cb) => {
      slowListeners.add(cb);
      return () => slowListeners.delete(cb);
    },
    isSlow,
    () => false,
  );
}

/**
 * False while the page scrolls (and briefly after), so a filter can step aside.
 * Only real scrolling counts: a wheel tick that can't scroll (at the top or the
 * bottom of the page) changes nothing. Pass active=false while the caller is
 * off screen, so scrolling elsewhere never re-renders it.
 */
export function usePageStill(delay = 220, active = true) {
  const [still, setStill] = useState(true);
  useEffect(() => {
    if (!active) return;
    let t: number | undefined;
    let moving = false;
    const onScroll = () => {
      if (!moving) {
        moving = true;
        setStill(false);
      }
      window.clearTimeout(t);
      t = window.setTimeout(() => {
        moving = false;
        setStill(true);
      }, delay);
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.clearTimeout(t);
      if (moving) setStill(true);
    };
  }, [delay, active]);
  return active ? still : true;
}

export function useRefractionSupported() {
  return useSyncExternalStore(
    () => () => {},
    detect,
    () => false,
  );
}

/** Builds the displacement map: R/G = 128 + 127 * displacement (x, y). */
function makeMap(w: number, h: number, radius: number, bevel: number): string {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const ctx = c.getContext("2d");
  if (!ctx) return "";
  const img = ctx.createImageData(w, h);
  const hw = w / 2;
  const hh = h / 2;
  const r = Math.min(radius, hw, hh);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const px = x + 0.5 - hw;
      const py = y + 0.5 - hh;
      const qx = Math.abs(px) - hw + r;
      const qy = Math.abs(py) - hh + r;
      const ox = Math.max(qx, 0);
      const oy = Math.max(qy, 0);
      const d = Math.hypot(ox, oy) + Math.min(Math.max(qx, qy), 0) - r; // < 0 inside
      let nx = 0;
      let ny = 0;
      if (qx > 0 && qy > 0) {
        const l = Math.hypot(qx, qy) || 1;
        nx = (qx / l) * Math.sign(px);
        ny = (qy / l) * Math.sign(py);
      } else if (qx > qy) nx = Math.sign(px);
      else ny = Math.sign(py);
      const depth = -d;
      let mag = 0;
      if (depth >= 0 && depth < bevel) {
        const t = 1 - depth / bevel;
        mag = 1 - Math.sqrt(Math.max(0, 1 - t * t)); // circular profile, steep at the rim
      }
      const i = (y * w + x) * 4;
      img.data[i] = 128 - nx * mag * 127; // pull from inside
      img.data[i + 1] = 128 - ny * mag * 127;
      img.data[i + 2] = 128;
      img.data[i + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);
  return c.toDataURL();
}

type Opts = { radius: number; bevel?: number; strength?: number; blur?: number; enabled?: boolean };

/**
 * Returns the filter element to render and the style to put on the surface.
 * The map is rebuilt when the size changes noticeably; in between it stretches.
 */
export function useRefraction(ref: RefObject<HTMLElement | null>, { radius, bevel = 18, strength = 28, blur = 0, enabled = true }: Opts) {
  const tooSlow = useSlow();
  const ok = useRefractionSupported() && enabled && !tooSlow;
  const id = `kd-refract-${useId().replace(/:/g, "")}`;
  const [size, setSize] = useState({ w: 0, h: 0 });
  const [map, setMap] = useState("");
  const built = useRef({ w: 0, h: 0 });
  const timer = useRef<number | undefined>(undefined);

  useEffect(() => {
    const el = ref.current;
    if (!ok || !el) return;
    const measure = () => {
      const w = Math.round(el.offsetWidth);
      const h = Math.round(el.offsetHeight);
      if (!w || !h) return;
      setSize((s) => (s.w === w && s.h === h ? s : { w, h }));
      const b = built.current;
      const far = !b.w || Math.abs(w - b.w) / b.w > 0.12 || Math.abs(h - b.h) / b.h > 0.12;
      window.clearTimeout(timer.current);
      const build = () => {
        built.current = { w, h };
        setMap(makeMap(w, h, radius, bevel));
      };
      if (far) build();
      else timer.current = window.setTimeout(build, 180);
    };
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    measure();
    return () => {
      ro.disconnect();
      window.clearTimeout(timer.current);
    };
  }, [ok, ref, radius, bevel]);

  const active = ok && !!map && size.w > 0;
  // Start the frame-time probe the first time the filter is really on.
  useEffect(() => {
    if (active) probe();
  }, [active]);
  const filter = active ? (
    <svg width="0" height="0" className="pointer-events-none absolute" aria-hidden focusable="false">
      <filter id={id} x="0" y="0" width="100%" height="100%" colorInterpolationFilters="sRGB">
        <feImage href={map} x="0" y="0" width={size.w} height={size.h} preserveAspectRatio="none" result="map" />
        {blur > 0 && <feGaussianBlur in="SourceGraphic" stdDeviation={blur} result="soft" />}
        {/* One pass: no RGB split, which tripled the cost. */}
        <feDisplacementMap in={blur > 0 ? "soft" : "SourceGraphic"} in2="map" scale={strength} xChannelSelector="R" yChannelSelector="G" result="bent" />
        <feColorMatrix in="bent" type="saturate" values="1.15" />
      </filter>
    </svg>
  ) : null;
  const style: CSSProperties | undefined = active ? { backdropFilter: `url(#${id})`, WebkitBackdropFilter: `url(#${id})` } : undefined;
  return { filter, style, active };
}
