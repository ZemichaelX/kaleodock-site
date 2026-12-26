/*
 * In-page half of the contrast check (scripts/contrast/run.mjs). Injected before any page
 * script (context.addInitScript), it gives the runner window.__kdc:
 *
 *   freeze()   holds the page still for a measurement: pauses every running animation and
 *              transition (document.getAnimations()), holds requestAnimationFrame callbacks
 *              and timers, pauses videos and stops the page clock (performance.now() and the
 *              rAF timestamp leave out frozen time, so a "50 ms later" frame is 50 ms of the
 *              page's own time, not of the runner's).
 *   collect()  lists every visible text element and control icon in the viewport, with its
 *              line boxes (clipped by the viewport, overflow ancestors and clip-path insets, occluded parts
 *              dropped), computed ink, opacity chain and required ratio.
 *   hideInk()  makes all text and the collected icons transparent (for the background shot).
 *   showInk()  undoes it. Transitions our style change starts are finished at once, so
 *              the shot shows the end state and nothing in flight moves.
 *   thaw()     resumes what freeze() held.
 *
 * The page must not change between the two screenshots: a MutationObserver counts DOM
 * changes the page makes itself; the runner retries a frame whose count moved.
 */
(() => {
  if (window.__kdc) return;
  const K = (window.__kdc = { frozen: false, mut: 0, paused: [], videos: [], frozenAt: 0, frozenTotal: 0, style: null, inertTouched: new WeakSet() });

  // ---- the page clock ---------------------------------------------------------------
  const realNow = performance.now.bind(performance);
  // Never backwards (#31): a slow frame's excess, taken out at the next frame (onFrame), makes the
  // clock stand still until real time has caught up, not step back. Stepping back made a wallpaper
  // fade that started just after a trim look older than the switch read just before it, and the
  // ink's watcher (lib/wallInk.ts, which ignores layers from before the switch) never saw it.
  let vlast = -Infinity;
  K.vlast = () => vlast;
  const vnow = () => {
    // On the capped clock (K.cap), the frame's own time: it moves 16.7 ms per rendered frame.
    const v = K.frameClock != null ? K.frameClock : (K.frozen ? K.frozenAt : realNow()) - K.frozenTotal;
    if (v > vlast) vlast = v;
    return vlast;
  };
  try {
    performance.now = vnow;
  } catch {}
  // 2026-12-22: the page's Web Animations on the same clock. A script that starts a WAAPI
  // animation at performance.now() (Framer Motion: animation.startTime = time.now()) set a start
  // time on the document timeline, which runs on the real clock: after a freeze the page's clock
  // ran behind it by the frozen time, every such animation counted as started that long ago and
  // ended in its first frame. The Try it wallpaper's 0.7 s crossfade never showed a frame in the
  // check after its first freeze (25, 50 and 75% all read the frame after it). Page scripts now
  // read and write start times and the timeline's time on the page's clock; this file keeps the
  // real ones (realStart, setRealStart, realTimeline).
  const stDesc = Object.getOwnPropertyDescriptor(Animation.prototype, "startTime");
  const tlDesc = typeof AnimationTimeline !== "undefined" ? Object.getOwnPropertyDescriptor(AnimationTimeline.prototype, "currentTime") : null;
  const onDoc = (a) => !a.timeline || a.timeline === document.timeline;
  K.realStart = (a) => stDesc.get.call(a);
  K.setRealStart = (a, v) => stDesc.set.call(a, v);
  K.realTimeline = () => (document.timeline ? (tlDesc ? tlDesc.get.call(document.timeline) : document.timeline.currentTime) : null);
  try {
    Object.defineProperty(Animation.prototype, "startTime", {
      configurable: true,
      enumerable: stDesc.enumerable,
      get() {
        const v = stDesc.get.call(this);
        return v == null || !onDoc(this) ? v : v - K.frozenTotal;
      },
      set(v) {
        stDesc.set.call(this, v == null || !onDoc(this) ? v : v + K.frozenTotal);
      },
    });
    if (tlDesc)
      Object.defineProperty(AnimationTimeline.prototype, "currentTime", {
        configurable: true,
        enumerable: tlDesc.enumerable,
        get() {
          const v = tlDesc.get.call(this);
          return v == null || this !== document.timeline ? v : (K.frozen ? K.frozenAt : v) - K.frozenTotal;
        },
      });
  } catch {}

  // ---- requestAnimationFrame: callbacks that come due while frozen wait ---------------
  const raf = window.requestAnimationFrame.bind(window);
  const caf = window.cancelAnimationFrame.bind(window);
  K.realRaf = raf;
  let seq = 0;
  const live = new Map(); // our id -> the browser's id
  const held = new Map(); // our id -> callback, due while frozen
  const schedule = (id, cb) =>
    live.set(
      id,
      raf((t) => {
        live.delete(id);
        if (K.frozen) return void held.set(id, cb);
        K.onFrame(t);
        cb(K.frameClock != null ? K.frameClock : t - K.frozenTotal);
      }),
    );
  window.requestAnimationFrame = (cb) => {
    const id = ++seq;
    schedule(id, cb);
    return id;
  };
  window.cancelAnimationFrame = (id) => {
    const r = live.get(id);
    if (r !== undefined) caf(r);
    live.delete(id);
    held.delete(id);
  };

  // ---- timers: a timeout due while frozen runs after thaw(); interval ticks are skipped --
  const st = window.setTimeout.bind(window);
  const ct = window.clearTimeout.bind(window);
  K.realSetTimeout = st;
  const heldT = new Map();
  // Round 25b: a timeout is due by the page's own clock, not the wall clock. Measuring a frame
  // takes a second or two of real time; counted, a page's 2 s safety net fired after two
  // frames of 50 ms (it changed the ink before the wallpaper it waited for had started).
  let tseq = 0;
  const tmap = new Map(); // our id -> the browser's current timer
  window.setTimeout = (fn, ms, ...args) => {
    if (typeof fn !== "function") return st(fn, ms, ...args);
    const id = 1e7 + ++tseq;
    const due = vnow() + (+ms || 0);
    const arm = (delay) =>
      tmap.set(
        id,
        st(() => {
          if (K.frozen) return void heldT.set(id, () => arm(Math.max(0, due - vnow())));
          const left = due - vnow();
          if (left > 1) return void arm(left);
          tmap.delete(id);
          fn(...args);
        }, delay),
      );
    arm(+ms || 0);
    return id;
  };
  window.clearTimeout = (id) => {
    heldT.delete(id);
    const r = tmap.get(id);
    tmap.delete(id);
    ct(r !== undefined ? r : id);
  };
  // Message-channel tasks (React's scheduler commits through one) and idle callbacks wait
  // while frozen too: a commit left to run between two frames mounted a wallpaper layer whose
  // fade then ran on, in real time, while the frame was measured.
  const RMC = window.MessageChannel;
  const onmsg = RMC && Object.getOwnPropertyDescriptor(MessagePort.prototype, "onmessage");
  if (RMC && onmsg && onmsg.set) {
    window.MessageChannel = class extends RMC {
      constructor() {
        super();
        const port = this.port1;
        let fn = null;
        onmsg.set.call(port, (ev) => {
          if (!fn) return;
          if (K.frozen) heldT.set(Symbol(), () => fn.call(port, ev));
          else fn.call(port, ev);
        });
        Object.defineProperty(port, "onmessage", { configurable: true, get: () => fn, set: (f) => void (fn = f) });
      }
    };
  }
  if (window.requestIdleCallback) {
    const ric = window.requestIdleCallback.bind(window);
    window.requestIdleCallback = (fn, opts) =>
      ric((d) => {
        if (K.frozen) heldT.set(Symbol(), () => fn({ didTimeout: true, timeRemaining: () => 0 }));
        else fn(d);
      }, opts);
  }
  const si = window.setInterval.bind(window);
  window.setInterval = (fn, ms, ...args) => (typeof fn !== "function" ? si(fn, ms, ...args) : si(() => !K.frozen && fn(...args), ms));

  // ---- DOM changes the page makes (ours are left out) ------------------------------------
  const ours = (n) => n === K.style || (n.nodeType === 1 && n.hasAttribute && n.hasAttribute("data-kdc-own"));
  const mo = new MutationObserver((recs) => {
    for (const r of recs) {
      if (r.type === "attributes" && r.attributeName && r.attributeName.startsWith("data-kdc")) continue;
      if (r.type === "attributes" && r.attributeName === "inert" && K.inertTouched.has(r.target)) continue;
      if (r.type === "childList" && [...r.addedNodes, ...r.removedNodes].every(ours)) continue;
      K.mut++;
    }
  });
  const startMo = () => mo.observe(document.documentElement, { subtree: true, childList: true, attributes: true, characterData: true });
  if (document.documentElement) startMo();
  else document.addEventListener("readystatechange", startMo, { once: true });

  K.freeze = () => {
    if (K.frozen) return K.mut;
    K.frozenAt = realNow();
    K.frozen = true;
    K.paused = document.getAnimations().filter((a) => a.playState === "running");
    // Held where the last rendered frame drew them: the timeline's time is the frame's, and
    // on a busy, throttled page the freeze task can come long after it (an animation went on
    // by 200 ms there, past the moment the page's own frame callback had seen).
    const tl = K.realTimeline();
    // Animations still waiting for their start time (an action's transition, started in the
    // frame just rendered): the compositor may already be running them, so the first
    // screenshot after the pause can still show the compositor's own copy (run.mjs takes a
    // throwaway screenshot first when there are any).
    K.pending = 0;
    for (const a of K.paused) {
      const st0 = K.realStart(a);
      if (st0 == null) K.pending++;
      a.pause();
      if (tl != null && st0 != null)
        try {
          a.currentTime = Math.max(0, (tl - st0) * (a.playbackRate || 1));
        } catch {}
    }
    K.videos = [...document.querySelectorAll("video")].filter((v) => !v.paused);
    for (const v of K.videos) v.pause();
    return K.mut;
  };
  K.thaw = () => {
    if (!K.frozen) return;
    K.frozenTotal += realNow() - K.frozenAt;
    K.frozen = false;
    K.runs = (K.runs || 0) + 1;
    // Resumed from where it was held, from the last frame's time (a start time, not play(): play()
    // waits for the next frame to start again, so an animation thawed for one frame at a time
    // never moved).
    const now = K.realTimeline();
    K.lastReal = realNow();
    K.lastTL = now;
    for (const a of K.paused) {
      try {
        if (K.capFrames && inHero(a)) {
          K.step(a);
          continue;
        }
        if (a.playState !== "paused") continue;
        const rate = a.playbackRate || 1;
        if (now != null && a.currentTime != null) K.setRealStart(a, now - a.currentTime / rate);
        else a.play();
      } catch {
        try {
          a.play();
        } catch {}
      }
    }
    K.paused = [];
    if (!K.capFrames) K.unstep();
    for (const v of K.videos) v.play().catch(() => {});
    K.videos = [];
    for (const [id, cb] of held) schedule(id, cb);
    held.clear();
    const due = [...heldT.values()];
    heldT.clear();
    for (const f of due) st(f, 0);
  };
  K.now = vnow;

  // ---- slow frames count as one 60 Hz frame (#31, 2026-12-22) --------------------------
  // While runFor lets the page run (K.capFrames), a frame that took longer than 16.7 ms on the
  // runner (software rendering, a decode as a wallpaper layer mounts) counts as 16.7 ms for the
  // page: the excess is taken out of the page's clock (performance.now, rAF timestamps, timers),
  // like frozen time, and every running animation's start moves on by it. A visitor's 60 Hz
  // screen shows every frame of a 250 ms crossfade; one slow runner frame carried the hero's
  // wallpaper fade (and the canvas's) from 0 to 0.68 or past the end, so no sample landed inside
  // it. Done once per frame, before any of the page's frame callbacks (onFrame, from the rAF
  // wrapper and from runFor's own tick).
  // Each on its own clock: the page's clock by when the frame's callbacks run (what its code
  // reads), the animations by the document timeline (the frame's time, which on a busy runner
  // drifts tens of ms from the other). Trimming animations by the page's clock pushed a new
  // fade's start past the timeline, and it never left 0.
  K.capFrames = false;
  K.lastT = null;
  K.lastReal = null;
  K.lastTL = null;
  K.trimmed = 0;
  const FRAME = 1000 / 60;
  K.onFrame = (t) => {
    if (K.frozen || (t != null && t === K.lastT)) return;
    if (t != null) K.lastT = t;
    const real = realNow();
    const prev = K.lastReal;
    K.lastReal = real;
    const tl = K.realTimeline();
    const prevTL = K.lastTL;
    K.lastTL = tl;
    if (!K.capFrames) return;
    // The page's clock: one 60 Hz frame per rendered frame (K.frameClock, read by vnow and passed
    // to rAF callbacks), whatever the frame took on the runner.
    if (t != null && K.frameClock != null) K.frameClock += FRAME;
    // The hero's own animations (the wallpaper layers' fades, the scrim, the glass fills): one
    // 60 Hz frame per rendered frame, stepped by hand (K.stepped). A CSS layer's fade otherwise
    // still jumped past every sample on a busy frame (the ink's restyle) under CSS glass.
    // Once per rendered frame (not from runFor's stop, which passes no frame). The hero's CSS
    // animations and transitions (a class's animation: the custom wallpaper's wp-o-in) join too.
    if (t != null)
      for (const a of document.getAnimations())
        try {
          if (a.playState === "running" && !K.stepped.has(a) && inHero(a)) K.step(a);
        } catch {}
    for (const a of t == null ? [] : [...K.stepped]) {
      try {
        if (a.playState === "idle") {
          K.stepped.delete(a);
          continue;
        }
        const end = Number(a.effect.getComputedTiming().endTime) || 0;
        const next = Math.min(end, Number(a.currentTime || 0) + FRAME * (a.playbackRate || 1));
        if (next >= end) {
          K.stepped.delete(a);
          a.finish();
        } else a.currentTime = next;
      } catch {
        K.stepped.delete(a);
      }
    }
    const ex = tl != null && prevTL != null ? tl - prevTL - FRAME : 0;
    if (ex <= 0.5) return;
    for (const a of document.getAnimations()) {
      try {
        if (a.playState !== "running" || !onDoc(a)) continue;
        const s0 = K.realStart(a);
        if (s0 != null) K.setRealStart(a, s0 + ex);
      } catch {}
    }
  };  /**
   * The capped clock on or off. On: the page's clock becomes the frame clock, from where it is.
   * Off: the page's own clock goes on from the frame clock's time (no jump either way).
   */
  K.frameClock = null;
  K.cap = (on) => {
    if (on) {
      if (K.frameClock == null) K.frameClock = vnow();
      K.capFrames = true;
      return;
    }
    if (K.frameClock != null) K.frozenTotal = (K.frozen ? K.frozenAt : realNow()) - K.frameClock;
    K.frameClock = null;
    K.capFrames = false;
  };
  K.stepped = new Set();
  const inHero = (a) => {
    const el = a.effect && a.effect.target;
    return !!(el && el.closest && el.closest("#top"));
  };
  K.step = (a) => {
    if (a.playState === "finished" || a.playState === "idle") return;
    if (a.playState !== "paused") a.pause();
    K.stepped.add(a);
  };
  const elAnimate = Element.prototype.animate;
  Element.prototype.animate = function (...args) {
    const a = elAnimate.apply(this, args);
    try {
      if (K.capFrames && inHero(a)) K.step(a);
    } catch {}
    return a;
  };
  // Back to the page's own clock (settling, scrolling): resumed from where they were stepped to.
  K.unstep = () => {
    const now = K.realTimeline();
    for (const a of K.stepped)
      try {
        if (a.playState !== "paused") continue;
        if (now != null && a.currentTime != null) K.setRealStart(a, now - a.currentTime / (a.playbackRate || 1));
        else a.play();
      } catch {}
    K.stepped.clear();
  };




  // Our injected rules live in a cascade layer declared before every other stylesheet:
  // for !important declarations the first layer wins, over later layers (Tailwind's) and
  // unlayered rules alike, so a page rule with !important cannot keep text or a
  // pass-through overlay as it is while we measure.
  const LAYER = "kdc-probe";
  // The declaration goes first in <head> (React 19 leaves foreign nodes in head alone when it
  // hydrates); until there is a head, the first measurement adds it.
  K.ensureLayer = () => {
    const head = document.head;
    if (!head) return;
    if (K.layerEl && K.layerEl.isConnected && head.firstChild === K.layerEl) return;
    const s = K.layerEl || document.createElement("style");
    s.setAttribute("data-kdc-own", "");
    s.textContent = `@layer ${LAYER};`;
    head.insertBefore(s, head.firstChild);
    K.layerEl = s;
  };
  K.ensureLayer();
  const finishOrCancel = (a) => {
    try {
      a.finish();
    } catch {
      try {
        a.cancel();
      } catch {}
    }
  };
  // Inject rules (in our layer). Transitions the change starts jump to their end at once,
  // so the shot is exact; only animations that did not exist before are touched.
  K.inject = (css) => {
    K.ensureLayer();
    const before = new Set(document.getAnimations());
    const s = document.createElement("style");
    s.setAttribute("data-kdc-own", "");
    s.textContent = `@layer ${LAYER} { ${css} }`;
    document.documentElement.appendChild(s);
    if (document.body) void document.body.offsetWidth;
    for (const a of document.getAnimations()) if (!before.has(a)) finishOrCancel(a);
    return s;
  };
  K.eject = (s) => {
    if (!s) return;
    const before = new Set(document.getAnimations());
    s.remove();
    if (document.body) void document.body.offsetWidth;
    for (const a of document.getAnimations()) if (!before.has(a)) finishOrCancel(a);
  };
  // Text goes transparent through -webkit-text-fill-color, not color: Tailwind's
  // transition-colors (and most transitions) do not include it, so hiding the ink starts no
  // transition and leaves a colour change in flight untouched.
  const INK_OFF = `
    *, *::before, *::after, *::marker, *::placeholder, *::first-line, *::first-letter {
      -webkit-text-fill-color: transparent !important;
      caret-color: transparent !important;
      -webkit-text-stroke-color: transparent !important;
    }
    svg text, svg tspan { fill: transparent !important; stroke: transparent !important; }
    [data-kdc-icon] { visibility: hidden !important; }
    [data-kdc-clip] { background-image: none !important; }
  `;
  K.hideInk = () => {
    K.style = K.inject(INK_OFF);
    return K.mut;
  };
  K.showInk = () => {
    K.eject(K.style);
    K.style = null;
    return K.mut;
  };

  // ---- collect ------------------------------------------------------------------------
  // Logotypes are exempt from contrast rules: the Kaleo fan mark (it also plays an intro
  // animation), the Windows mark on the Start button, and the services' brand marks in the
  // widget frame (svg.wf-logo: Gmail, WhatsApp, Stripe and the rest; the inline svg twin of
  // the dock's app icons, which are <img> and skipped for the same reason). Fluent Emoji
  // (svg.wf-emoji) and the weather illustrations (svg.weather-glyph: a sun, a cloud, rain, in
  // their own colours) and the widgets' key art (svg.wf-art: a game's cover, a sky and a ridge)
  // are pictures, not glyphs, like any other image.
  const LOGOS = 'svg.fan-intro, a[aria-label="Kaleo Dock home"] svg, button[aria-label="Start"] svg, svg.wf-logo, svg.wf-emoji, svg.weather-glyph, svg.wf-art';
  const CONTROL = 'a, button, [role="button"], [role="tab"], [role="menuitem"], [role="menuitemradio"], [role="switch"], [role="checkbox"], [role="radio"], [role="option"], [role="link"], label, summary, select';
  const SKIP_TAGS = new Set(["SCRIPT", "STYLE", "NOSCRIPT", "TEMPLATE", "TITLE", "HEAD", "OPTION"]);

  const parseColor = (c) => {
    const m = String(c).match(/rgba?\(([^)]+)\)/);
    if (m) {
      const p = m[1].split(/[\s,/]+/).filter(Boolean).map(Number);
      return [p[0], p[1], p[2], p.length > 3 ? p[3] : 1];
    }
    const m2 = String(c).match(/color\(srgb ([\d.]+) ([\d.]+) ([\d.]+)(?: \/ ([\d.]+))?\)/);
    if (m2) return [m2[1] * 255, m2[2] * 255, m2[3] * 255, m2[4] !== undefined ? +m2[4] : 1];
    // Any other colour (oklch(), lab(), color(display-p3 ...), a color-mix() result kept in its
    // own space): drawn into one canvas pixel, which gives its sRGB bytes. Without this an
    // accent mixed in oklch was dropped, and a progress ring was judged by its 20% track alone.
    return otherColor(String(c));
  };
  const colorCache = new Map();
  let colorCtx = null;
  const otherColor = (c) => {
    if (!c || c === "none" || /^url\(|^(transparent|currentcolor|context-fill|context-stroke)$/i.test(c)) return null;
    if (colorCache.has(c)) return colorCache.get(c);
    let out = null;
    try {
      colorCtx ??= Object.assign(document.createElement("canvas"), { width: 1, height: 1 }).getContext("2d", { willReadFrequently: true });
      colorCtx.clearRect(0, 0, 1, 1);
      colorCtx.fillStyle = "rgb(1 2 3 / 0)";
      colorCtx.fillStyle = c;
      // A colour the canvas does not take leaves the sentinel: unknown.
      if (colorCtx.fillStyle !== "rgba(1, 2, 3, 0)") {
        colorCtx.fillRect(0, 0, 1, 1);
        const d = colorCtx.getImageData(0, 0, 1, 1).data;
        out = [d[0], d[1], d[2], d[3] / 255];
      }
    } catch {}
    colorCache.set(c, out);
    return out;
  };

  const shortSel = (el) => {
    const parts = [];
    for (let e = el, i = 0; e && e.nodeType === 1 && i < 4; e = e.parentElement, i++) {
      let s = e.tagName.toLowerCase();
      if (e.id) {
        parts.unshift(`${s}#${e.id}`);
        break;
      }
      const cls = String(e.getAttribute("class") || "")
        .split(/\s+/)
        .filter((c) => c && !/[[\]:/()!.%#]/.test(c) && !/^(flex|grid|block|inline|relative|absolute|fixed|hidden|items-|justify-|gap-|p[xytblr]?-|m[xytblr]?-|w-|h-|min-|max-|text-|font-|leading-|tracking-|rounded|shrink|grow|self-|place-|overflow|pointer-|select-|truncate|whitespace|transition|duration|ease|opacity|z-|top-|left-|right-|bottom-|inset|order-|col-|row-|aspect|object-|origin-|translate|scale|lg:|md:|sm:)/.test(c))
        .slice(0, 2);
      if (cls.length) s += "." + cls.join(".");
      else if (e.getAttribute("aria-label")) s += `[aria-label="${e.getAttribute("aria-label").slice(0, 30)}"]`;
      parts.unshift(s);
    }
    return parts.join(" > ");
  };

  const collect = () => {
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    for (const e of document.querySelectorAll("[data-kdc-icon], [data-kdc-clip]")) {
      e.removeAttribute("data-kdc-icon");
      e.removeAttribute("data-kdc-clip");
    }
    const css = new Map();
    const cs = (e) => {
      let s = css.get(e);
      if (!s) css.set(e, (s = getComputedStyle(e)));
      return s;
    };
    /*
     * Elements in the middle of a finite fade of their opacity (a CSS transition or animation, or
     * a Web Animation, running or held by freeze()): a panel opening or closing, a card leaving.
     * Loops (a pulse) are not fades. run.mjs does not count a failure of text inside one
     * while the fade holds it below full opacity: the text and its own surface are on their
     * way in or out together (README).
     */
    const fadingEls = new Set();
    const rollEls = new Set();
    for (const a of document.getAnimations()) {
      const t = a.effect && a.effect.target;
      if (!t || a.playState === "finished" || a.playState === "idle") continue;
      if (a.effect.getTiming && a.effect.getTiming().iterations === Infinity) continue;
      let props = [];
      if (a.transitionProperty) props = [a.transitionProperty];
      else
        try {
          props = a.effect.getKeyframes().flatMap((k) => Object.keys(k));
        } catch {}
      if (props.includes("opacity")) fadingEls.add(t);
      // #31: a digit rolling in or out of its clipped slot (RollingNumber, .mo-roll): its own
      // animation, as a fade is. Text that moves inside a box that clips it (its parent or the
      // one above) with a finite transform animation; it is measured once it rests.
      else if (props.some((p) => p === "transform" || p === "translate")) {
        const clipped = (e) => !!e && /clip|hidden/.test(getComputedStyle(e).overflowY);
        if (clipped(t.parentElement) || clipped(t.parentElement?.parentElement)) rollEls.add(t);
      }
    }
    // A fade a script drives (Framer Motion writes the inline opacity each frame, with no
    // Animation object): an element whose inline opacity moved since the last frame measured.
    // Keyed on the page having run since (thaw), not on its clock: the check's clock can stand
    // still across a slow frame (onFrame), and two samples then looked like one frame.
    // A page measured before it ever ran (no thaw yet: K.runs unset) still gets its maps.
    if (!K.oCur || K.oFrameT !== (K.runs || 0)) {
      K.oPrev = K.oCur || new WeakMap();
      K.oCur = new WeakMap();
      K.oFrameT = K.runs || 0;
    }
    for (const e of document.querySelectorAll("[style*='opacity']")) {
      const v = e.style.opacity;
      K.oCur.set(e, v);
      const was = K.oPrev.get(e);
      if (was !== undefined && was !== v && +v < 1) fadingEls.add(e);
    }
    const chain = (el) => {
      let o = 1;
      let blend = false;
      let fading = false;
      // #31: how much of the opacity is the element's own fade (a number, so `fading` stays truthy).
      let fadeO = 1;
      for (let e = el; e && e.nodeType === 1; e = e.parentElement) {
        const s = cs(e);
        o *= +s.opacity;
        if (fadingEls.has(e) && +s.opacity < 0.98) {
          fading = true;
          fadeO *= +s.opacity;
        }
        if (rollEls.has(e)) fading = true;
        if (s.mixBlendMode !== "normal" || (s.filter !== "none" && !/^drop-shadow/.test(s.filter))) blend = true;
      }
      return { o, blend, fading: fading ? Math.max(0.001, Math.round(fadeO * 1000) / 1000) : false };
    };
    // An inactive control (disabled): WCAG sets no contrast for it; run.mjs does not count it.
    const inactive = (el) => !!el.closest(":disabled, [aria-disabled='true']");
    const clip = (el) => {
      const r = { l: 0, t: 0, r: vw, b: vh };
      // Round 35: the legacy clip property, on the element or above it (position absolute or
      // fixed): rect(top, right, bottom, left). An sr-only label (clip: rect(0 0 0 0)) paints
      // nothing, and was measured as "New York" in the dock's weather chip, over the glyph beside it.
      for (let e = el; e && e !== document.documentElement && e !== document.body; e = e.parentElement) {
        const s = cs(e);
        const rc = /^rect\(([^)]*)\)/.exec(s.clip || "");
        if (rc && /absolute|fixed/.test(s.position)) {
          const q = e.getBoundingClientRect();
          const v = rc[1].split(/[\s,]+/).filter(Boolean).map((x) => (x === "auto" ? NaN : parseFloat(x)));
          r.t = Math.max(r.t, q.top + (Number.isNaN(v[0]) ? 0 : v[0]));
          r.r = Math.min(r.r, Number.isNaN(v[1]) ? q.right : q.left + v[1]);
          r.b = Math.min(r.b, Number.isNaN(v[2]) ? q.bottom : q.top + v[2]);
          r.l = Math.max(r.l, q.left + (Number.isNaN(v[3]) ? 0 : v[3]));
        }
        // The element's own clip-path inset (Tailwind's sr-only: inset(50%) clips it to nothing);
        // an ancestor's is handled with overflow below.
        const own = e === el && /^inset\(([^)]*)\)/.exec(s.clipPath || "");
        if (own) {
          const q = e.getBoundingClientRect();
          const v = own[1].split(/\s+round\s+/)[0].trim().split(/\s+/);
          const [t, rt, bt, l] = [v[0], v[1] ?? v[0], v[2] ?? v[0], v[3] ?? v[1] ?? v[0]];
          const len = (x, size) => (x.endsWith("%") ? (parseFloat(x) / 100) * size : parseFloat(x) || 0);
          r.l = Math.max(r.l, q.left + len(l, q.width));
          r.r = Math.min(r.r, q.right - len(rt, q.width));
          r.t = Math.max(r.t, q.top + len(t, q.height));
          r.b = Math.min(r.b, q.bottom - len(bt, q.height));
        }
        if (s.position === "fixed") break;
      }
      for (let e = el.parentElement; e && e !== document.documentElement && e !== document.body; e = e.parentElement) {
        const s = cs(e);
        const x = s.overflowX !== "visible";
        const y = s.overflowY !== "visible";
        if (x || y || /paint|strict|content/.test(s.contain)) {
          const q = e.getBoundingClientRect();
          if (x || s.contain !== "none") {
            r.l = Math.max(r.l, q.left);
            r.r = Math.min(r.r, q.right);
          }
          if (y || s.contain !== "none") {
            r.t = Math.max(r.t, q.top);
            r.b = Math.min(r.b, q.bottom);
          }
        }
        // A clip-path inset (the Before and after halves while the divider moves): what lies
        // outside it isn't painted, like overflow, so only the part inside is measured.
        const inset = /^inset\(([^)]*)\)/.exec(s.clipPath || "");
        if (inset) {
          const q = e.getBoundingClientRect();
          const v = inset[1].split(/\s+round\s+/)[0].trim().split(/\s+/);
          const [t, rt, bt, l] = [v[0], v[1] ?? v[0], v[2] ?? v[0], v[3] ?? v[1] ?? v[0]];
          const len = (x, size) => (x.endsWith("%") ? (parseFloat(x) / 100) * size : parseFloat(x) || 0);
          r.l = Math.max(r.l, q.left + len(l, q.width));
          r.r = Math.min(r.r, q.right - len(rt, q.width));
          r.t = Math.max(r.t, q.top + len(t, q.height));
          r.b = Math.min(r.b, q.bottom - len(bt, q.height));
        }
        if (s.position === "fixed") break;
      }
      return r;
    };
    // Round 32: the opaque fill the text sits on (a badge, a chip, a pill: itself or up to two
    // parents up), as a rounded box. The analyzer judges the text against that fill only: the
    // band round small glyphs reaches its anti-aliased rim and what lies past it (a 7.5 px "3"
    // in an 11 px badge, the dock drawn smaller while editing), which is not the text's ground.
    // A translucent fill or an image on the way stops the search: then what shows through counts.
    const backingOf = (el) => {
      for (let e = el, k = 0; e && k < 3; e = e.parentElement, k++) {
        const s = cs(e);
        if (s.backgroundImage && s.backgroundImage !== "none") return null;
        const c = parseColor(s.backgroundColor);
        if (c && c[3] >= 0.9) {
          const q = e.getBoundingClientRect();
          const k2 = e.offsetWidth ? q.width / e.offsetWidth : 1;
          const r = (parseFloat(s.borderTopLeftRadius) || 0) * k2;
          return { x: q.left, y: q.top, w: q.width, h: q.height, r: Math.min(r, q.width / 2, q.height / 2), fill: c };
        }
        if (c && c[3] > 0.02) return null;
      }
      return null;
    };
    const cut = (q, c) => {
      const l = Math.max(q.left, c.l);
      const t = Math.max(q.top, c.t);
      const r = Math.min(q.right, c.r);
      const b = Math.min(q.bottom, c.b);
      return r - l >= 2 && b - t >= 2 ? { x: Math.floor(l), y: Math.floor(t), w: Math.ceil(r) - Math.floor(l), h: Math.ceil(b) - Math.floor(t) } : null;
    };
    const related = (el, hit) => hit === el || el.contains(hit) || hit.contains(el);
    // Does this element paint something that hides what is under it? Layout wrappers,
    // elements below 10% opacity and empty boxes do not.
    const paints = new Map();
    const opaqueish = (e) => {
      if (paints.has(e)) return paints.get(e);
      let v = false;
      const s = cs(e);
      if (chain(e).o >= 0.1) {
        const bg = parseColor(s.backgroundColor);
        v =
          (bg && bg[3] > 0.1) ||
          s.backgroundImage !== "none" ||
          (s.backdropFilter && s.backdropFilter !== "none") ||
          /^(IMG|CANVAS|VIDEO|svg|INPUT|TEXTAREA)$/i.test(e.tagName) ||
          [...e.childNodes].some((n) => n.nodeType === 3 && /\S/.test(n.data));
      }
      paints.set(e, v);
      return v;
    };
    // A box is occluded when, at two of three points along it, the topmost thing that paints
    // is not the element (or its own control). Hit testing runs with pointer-events forced on
    // (see collect), so overlays that ignore the pointer, a closing tray, a scrim, still count.
    const visibleAt = (el, b) => {
      const pts = [
        [b.x + b.w / 2, b.y + b.h / 2],
        [b.x + Math.min(b.w - 1, 4), b.y + b.h / 2],
        [b.x + Math.max(1, b.w - 4), b.y + b.h / 2],
      ];
      const ctl = el.closest(CONTROL);
      let seen = 0;
      for (const [x, y] of pts) {
        let ok = true;
        for (const hit of document.elementsFromPoint(x, y)) {
          if (related(el, hit) || (ctl && ctl.contains(hit))) break;
          if (opaqueish(hit)) {
            ok = false;
            break;
          }
        }
        if (ok) seen++;
      }
      return seen >= 2;
    };
    const style = (el) => {
      const s = cs(el);
      const fs = parseFloat(s.fontSize) || 16;
      const w = parseInt(s.fontWeight, 10) || 400;
      // Visual size: a transform scale on the way up changes what the eye reads.
      const scale = el.offsetHeight > 0 ? el.getBoundingClientRect().height / el.offsetHeight : 1;
      const px = fs * (scale > 0.2 && scale < 5 ? scale : 1);
      return { px: Math.round(px * 10) / 10, weight: w, display: px >= 24 || (px >= 18.66 && w >= 700) };
    };
    // Over the hero's wallpaper: inside the hero, or the nav (and its menu) while the hero is
    // under it (run.mjs, the crossfade rule).
    const hero = document.querySelector("#top");
    const heroBottom = hero ? hero.getBoundingClientRect().bottom : -1;
    const overHero = (el) => !!(el.closest("#top") || (heroBottom > 80 && el.closest(".topnav-wrap")));
    const items = [];
    const els = [];
    const excluded = { hidden: 0, faded: 0, offscreen: 0, occluded: 0, cut: 0 };
    // KD-423: an icon, or a single line of text, that the WINDOW's edge cuts so that less than half
    // of its height is inside is left out of this frame (a 5 px strip of the Before and after dock's
    // bell at the bottom edge read its unread badge as background: 2.53). It is judged in the frames
    // where it is whole; run.mjs fails the job, NOT JUDGED, for one that never is. Cut by anything
    // else on the page, or a longer text block, it is judged as before.
    const cutList = [];
    const windowCut = (q) => {
      const h = q.bottom - q.top;
      if (!(h > 0) || (q.top >= 0 && q.bottom <= vh)) return false;
      return Math.min(q.bottom, vh) - Math.max(q.top, 0) < h / 2;
    };
    const visible = (el) => {
      const s = cs(el);
      if (s.visibility !== "visible" || s.display === "none") return false;
      if (el.checkVisibility && !el.checkVisibility({ contentVisibilityAuto: true, visibilityProperty: true })) return false;
      return true;
    };

    /*
     * Floating surfaces (position fixed or sticky: the nav, a sticky filter bar, back to top,
     * a picker) and what they paint. Text that runs partly under one (a line half under the
     * nav, the footer's small print beside back to top) is measured on its visible part only:
     * the pixels the floating surface covers are left out of that text's glyphs and
     * background (`masks`), because they belong to the surface on top, not to what is behind
     * the text. Text wholly under one is occluded as before. Text inside the surface is never
     * masked by it, and a surface counts only where it is above the text (hit test).
     */
    const surfaceOf = (e) => {
      const s = cs(e);
      const bg = parseColor(s.backgroundColor);
      return (bg && bg[3] > 0.1) || s.backgroundImage !== "none" || (s.backdropFilter && s.backdropFilter !== "none") || /^(IMG|CANVAS|VIDEO)$/i.test(e.tagName);
    };
    // The dock's floating panels (a notification toast, a tray flyout) float over the desktop
    // and the Edit panel whatever their position property (absolute inside the dock): round
    // 25b, a toast over the lower half of an Edit tray option was read as its background.
    const FLOATING = ".td-toast, .td-pop";
    const floaters = [];
    for (const f of document.body ? document.body.querySelectorAll("*") : []) {
      const p = cs(f).position;
      const panel = f.matches(FLOATING);
      if (p !== "fixed" && p !== "sticky" && !panel) continue;
      // A panel inside a sticky or fixed surface (the hero's stage) is its own floating surface.
      if (!panel && floaters.some((x) => x.el.contains(f))) continue;
      if (!visible(f) || chain(f).o < 0.1) continue;
      const rects = [];
      // The surface's own drop shadow is part of it: it is painted by the surface, over the page.
      const shadowOut = (e) => {
        const o = { l: 0, t: 0, r: 0, b: 0 };
        const re = /(rgba?\([^)]*\)|color\([^)]*\))?\s*(-?[\d.]+)px\s+(-?[\d.]+)px\s+([\d.]+)px\s+(-?[\d.]+)px(\s+inset)?/g;
        for (const m of String(cs(e).boxShadow || "").matchAll(re)) {
          if (m[6]) continue;
          const c = m[1] ? parseColor(m[1]) : null;
          if (c && c[3] < 0.05) continue;
          const [x, y, blur, spread] = [+m[2], +m[3], +m[4], +m[5]];
          o.l = Math.max(o.l, blur + spread - x);
          o.r = Math.max(o.r, blur + spread + x);
          o.t = Math.max(o.t, blur + spread - y);
          o.b = Math.max(o.b, blur + spread + y);
        }
        return o;
      };
      const add = (e) => {
        const q = e.getBoundingClientRect();
        const sh = shadowOut(e);
        if (q.width * q.height >= 64 && q.right > 0 && q.bottom > 0 && q.left < vw && q.top < vh)
          rects.push({ l: q.left, t: q.top, r: q.right, b: q.bottom, sl: q.left - sh.l, st: q.top - sh.t, sr: q.right + sh.r, sb: q.bottom + sh.b, el: e });
      };
      if (surfaceOf(f)) add(f);
      else for (const d of f.querySelectorAll("*")) if (rects.length < 24 && visible(d) && surfaceOf(d) && !rects.some((x) => x.el.contains(d))) add(d);
      if (rects.length) floaters.push({ el: f, rects, fixed: cs(f).position === "fixed" });
    }
    const masksFor = (el, boxes) => {
      const out = [];
      for (const f of floaters) {
        if (f.el.contains(el)) continue;
        const mask = (q) => out.push({ x: Math.floor(q.sl), y: Math.floor(q.st), w: Math.ceil(q.sr) - Math.floor(q.sl), h: Math.ceil(q.sb) - Math.floor(q.st) });
        for (const q of f.rects) {
          let done = false;
          for (const b of boxes) {
            const l = Math.max(b.x, q.l);
            const t = Math.max(b.y, q.t);
            const r = Math.min(b.x + b.w, q.r);
            const bt = Math.min(b.y + b.h, q.b);
            if (r - l < 1 || bt - t < 1) continue;
            // Above the text here? The surface (or something in it) comes before the text in paint order.
            for (const hit of document.elementsFromPoint((l + r) / 2, (t + bt) / 2)) {
              if (q.el === hit || q.el.contains(hit)) {
                mask(q);
                break;
              }
              if (related(el, hit)) break;
            }
            done = true;
            break;
          }
          // Only under its drop shadow: a fixed surface (the nav, back to top) is above the page.
          if (!done && f.fixed && boxes.some((b) => Math.min(b.x + b.w, q.sr) - Math.max(b.x, q.sl) >= 1 && Math.min(b.y + b.h, q.sb) - Math.max(b.y, q.st) >= 1)) mask(q);
        }
      }
      return out;
    };

    // Text: every element with its own non-blank text.
    const groups = new Map();
    const tw = document.createTreeWalker(document.body || document.documentElement, NodeFilter.SHOW_TEXT);
    for (let n = tw.nextNode(); n; n = tw.nextNode()) {
      if (!/\S/.test(n.data)) continue;
      const p = n.parentElement;
      if (!p || SKIP_TAGS.has(p.tagName)) continue;
      if (!groups.has(p)) groups.set(p, []);
      groups.get(p).push(n);
    }
    const range = document.createRange();
    for (const [el, nodes] of groups) {
      if (!visible(el)) {
        excluded.hidden++;
        continue;
      }
      const { o, blend, fading } = chain(el);
      if (o < 0.1) {
        excluded.faded++;
        continue;
      }
      const c = clip(el);
      let boxes = [];
      for (const n of nodes) {
        range.selectNodeContents(n);
        for (const q of range.getClientRects()) {
          const b = cut(q, c);
          if (b) boxes.push(b);
        }
      }
      if (!boxes.length) {
        excluded.offscreen++;
        continue;
      }
      boxes = boxes.filter((b) => visibleAt(el, b));
      if (!boxes.length) {
        excluded.occluded++;
        continue;
      }
      // KD-423: a single line the window's edge cuts to under half its height (its whole line box,
      // before any cut, against the window alone).
      {
        const raw = [];
        for (const n of nodes) {
          range.selectNodeContents(n);
          for (const q of range.getClientRects()) if (q.width > 0 && q.height > 0) raw.push(q);
        }
        const top = Math.min(...raw.map((q) => q.top));
        const bottom = Math.max(...raw.map((q) => q.bottom));
        const line = Math.max(...raw.map((q) => q.height));
        if (raw.length && bottom - top <= line * 1.5 && windowCut({ top, bottom })) {
          excluded.cut++;
          cutList.push({ kind: "text", sel: shortSel(el), text: nodes.map((n) => n.data).join(" ").replace(/\s+/g, " ").trim().slice(0, 60) });
          continue;
        }
      }
      const s = cs(el);
      const clipText = /text/.test(s.backgroundClip || s.webkitBackgroundClip || "");
      const ink = parseColor(s.webkitTextFillColor && s.webkitTextFillColor !== s.color && !clipText ? s.webkitTextFillColor : s.color);
      // Transparent ink (below 10% with its opacity chain) is not visible text.
      if (!clipText && ink && ink[3] * o < 0.1) {
        excluded.faded++;
        continue;
      }
      if (clipText) el.setAttribute("data-kdc-clip", "");
      const st = style(el);
      els.push(el);
      items.push({
        kind: "text",
        sel: shortSel(el),
        text: nodes.map((n) => n.data).join(" ").replace(/\s+/g, " ").trim().slice(0, 60),
        boxes: boxes.slice(0, 40),
        masks: masksFor(el, boxes.slice(0, 40)),
        ink,
        opacity: Math.round(o * 1000) / 1000,
        pixelInk: blend || clipText,
        overHero: overHero(el),
        fading: fading || undefined,
        inactive: inactive(el) || undefined,
        backing: backingOf(el) || undefined,
        ...st,
        required: st.display ? 3 : 4.5,
      });
    }
    // Text fields: their value or placeholder.
    for (const el of document.querySelectorAll("input:not([type=hidden]):not([type=checkbox]):not([type=radio]):not([type=range]):not([type=color]), textarea")) {
      if (!visible(el) || !(el.value || el.placeholder)) continue;
      const { o, fading } = chain(el);
      if (o < 0.1) continue;
      const q = el.getBoundingClientRect();
      const s = cs(el);
      const pl = parseFloat(s.paddingLeft) + parseFloat(s.borderLeftWidth);
      const pr = parseFloat(s.paddingRight) + parseFloat(s.borderRightWidth);
      const b = cut({ left: q.left + pl, right: q.right - pr, top: q.top + q.height * 0.2, bottom: q.bottom - q.height * 0.2 }, clip(el));
      if (!b || !visibleAt(el, b)) continue;
      const ph = !el.value;
      let ink = parseColor(s.color);
      if (ph) {
        const pcs = getComputedStyle(el, "::placeholder");
        ink = parseColor(pcs.color) || ink;
      }
      if (ink && ink[3] * o < 0.1) continue;
      const st = style(el);
      els.push(el);
      items.push({ kind: "text", sel: shortSel(el) + (ph ? "::placeholder" : ""), text: (el.value || el.placeholder).slice(0, 60), boxes: [b], masks: masksFor(el, [b]), ink, opacity: Math.round(o * 1000) / 1000, pixelInk: false, overHero: overHero(el), fading: fading || undefined, inactive: inactive(el) || undefined, ...st, required: st.display ? 3 : 4.5 });
    }
    // Icons: glyph icons (inline svg; the Kitset icons are inline svg) inside a
    // control, 6 to 48 px. Images are not glyphs: they are the apps' own logos (the dock's
    // app icons, brand marks, exempt like any logotype) and wallpaper thumbnails.
    // KD-015: and an icon drawn over a text field (the email field's mail icon): it sits beside the
    // input, not inside a control, so it was never measured while it went off-white on the field's
    // off-white in the dark Scenes (1.1:1). Named after its field.
    const FIELD = "input:not([type=hidden]):not([type=checkbox]):not([type=radio]):not([type=range]):not([type=color]), textarea";
    const fieldOf = (e) => {
      const r = e.getBoundingClientRect();
      const cx = r.left + r.width / 2;
      const cy = r.top + r.height / 2;
      for (let p = e.parentElement, up = 0; p && up < 3; p = p.parentElement, up++)
        for (const f of p.querySelectorAll(FIELD)) {
          const q = f.getBoundingClientRect();
          if (cx >= q.left && cx <= q.right && cy >= q.top && cy <= q.bottom) return f;
        }
      return null;
    };
    const icons = [...document.querySelectorAll("svg")].filter((e) => {
      if (e.parentElement && e.parentElement.closest("svg")) return false;
      if (e.matches(LOGOS)) return false;
      return !!e.closest(CONTROL) || !!fieldOf(e);
    });
    for (const el of icons) {
      const q = el.getBoundingClientRect();
      if (q.width < 6 || q.height < 6 || q.width > 48 || q.height > 48) continue;
      if (!visible(el)) continue;
      const { o, blend, fading } = chain(el);
      if (o < 0.1) continue;
      const b = cut(q, clip(el));
      if (!b) continue;
      if (!visibleAt(el, b)) continue;
      // KD-423: cut by the window's edge to under half its height (its own box against the window).
      if (windowCut(q)) {
        const c0 = el.closest(CONTROL) ?? fieldOf(el);
        excluded.cut++;
        cutList.push({ kind: "icon", sel: shortSel(el), text: (c0.getAttribute("aria-label") || c0.textContent || c0.getAttribute("placeholder") || "").replace(/\s+/g, " ").trim().slice(0, 60) });
        continue;
      }
      // A one-colour icon (a Kitset icon: every shape filled or stroked with currentColor) has
      // a computed ink. A multi-colour one (a logo mark, a coloured glyph) is judged by its
      // most extreme glyph pixels instead (ink stays null).
      let ink = null;
      if (el.tagName.toLowerCase() === "svg") {
        const inks = new Set();
        for (const sh of el.querySelectorAll("path, circle, rect, ellipse, polygon, line, polyline, text")) {
          const s = cs(sh);
          if (s.display === "none" || s.visibility !== "visible") continue;
          for (const [paint, op] of [
            [s.fill, +s.fillOpacity],
            [s.stroke, +s.strokeOpacity],
          ]) {
            // A gradient or pattern paint (url(#...)) is a colour too: the icon is multi-colour,
            // judged by its pixels (a weather glyph's sun, not its 50% highlight rim alone).
            if (/^url\(/.test(paint) && op * +s.opacity > 0.02) inks.add(paint);
            const f = parseColor(paint);
            if (paint === "none" || !f || f[3] * op * +s.opacity <= 0.02) continue;
            const c = [f[0], f[1], f[2], Math.round(f[3] * op * +s.opacity * 1000) / 1000];
            inks.add(c.join(","));
            ink = c;
          }
        }
        if (inks.size !== 1) ink = null;
      }
      el.setAttribute("data-kdc-icon", "");
      const ctl = el.closest(CONTROL) ?? fieldOf(el);
      els.push(el);
      items.push({
        kind: "icon",
        sel: shortSel(el),
        text: (ctl.getAttribute("aria-label") || ctl.textContent || ctl.getAttribute("placeholder") || "").replace(/\s+/g, " ").trim().slice(0, 60),
        boxes: [b],
        masks: masksFor(el, [b]),
        ink,
        opacity: Math.round(o * 1000) / 1000,
        pixelInk: blend || !ink,
        overHero: overHero(el),
        fading: fading || undefined,
        inactive: inactive(el) || undefined,
        px: Math.round(Math.max(q.width, q.height)),
        weight: 0,
        display: true,
        required: 3,
      });
    }
    // KD-295: a ring's sweep on the hero's cards, the mark that carries a value without words. Only the
    // sweep is hidden for the background shot, so it is judged on its own track. (Stream's lime ring
    // held 1.05:1 on a card that had turned light, and nothing measured it.) The day's bar isn't
    // here: the line under it says the same in words.
    for (const el of document.querySelectorAll(".kit-w .wf-ring svg circle:last-child")) {
      const box = el.ownerSVGElement;
      if (!visible(box)) continue;
      const { o, blend, fading } = chain(box);
      if (o < 0.1) continue;
      const b = cut(box.getBoundingClientRect(), clip(box));
      if (!b || !visibleAt(box, b)) continue;
      const ink = parseColor(cs(el).stroke);
      el.setAttribute("data-kdc-icon", "");
      els.push(el);
      items.push({
        kind: "icon",
        sel: shortSel(box),
        text: `${el.closest(".kit-w").getAttribute("aria-label") || "Card"}: its ring`,
        boxes: [b],
        masks: masksFor(box, [b]),
        ink,
        opacity: Math.round(o * 1000) / 1000,
        pixelInk: blend || !ink,
        overHero: overHero(box),
        fading: fading || undefined,
        weight: 0,
        display: true,
        middle: true,
        required: 3,
      });
    }
    K.lastEls = els;
    return { items, excluded, cut: cutList, heroShare: K.heroShare(), scrollY: Math.round(window.scrollY), t: Math.round(vnow()), vw, vh };
  };
  /**
   * How far the hero's wallpaper crossfade is in this frame: the new wallpaper's share of the
   * picture (0..1), or null when none is running. WebGL: the engine's own share (exposed with
   * ?glassdebug as window.__kdGlass). CSS glass: the fading layer's opacity (.wall-in for a
   * Scene, .hero-custom-wall for a pick; a layer going out gives the new one 1 - opacity).
   */
  K.heroShare = () => {
    const g = window.__kdGlass;
    // The canvas when it is what the hero shows (desktopShowing; it stays hidden until it has
    // drawn), else the CSS layers under it.
    // Round 44: what the canvas last painted (drawnMix, drawnShare), not the engine's clock (mix),
    // and whenever the canvas is the picture on screen, whatever the glass mode: a canvas that has
    // shown itself keeps drawing the wallpaper when the glass falls back to CSS on a slow machine,
    // and the CSS layers under it are not what is seen. (Reading the clock, a CI frame whose canvas
    // still showed both wallpapers half and half read as "no crossfade": the clock had reached 1
    // and the canvas had not painted that frame. The text's tone changes in the paint too.)
    if (g && g.desktopShowing) {
      const m = g.drawnMix ?? g.mix;
      if (m > 0 && m < 1) return Math.round((g.drawnShare ?? g.share) * 1000) / 1000;
      // Overnight round (the Island's "Mara Ilse" at Desktop to Focus, 700 to 800 ms, in four CI
      // jobs on slow runners): the canvas reported its fade painted (drawnMix 1, so the new tone
      // was in), but the picture captured under the text was still the mid-grey dissolve of the
      // two wallpapers, and the same switch's CSS layer was at 0.56 to 0.68. On such a runner the
      // canvas's readout runs ahead of what is captured, so the later of the two fades decides:
      // a CSS layer still fading keeps the frame inside the crossfade.
    }
    for (const el of document.querySelectorAll("#top .wall-in, #top .hero-custom-wall")) {
      const o = +getComputedStyle(el).opacity;
      if (o > 0 && o < 1) return Math.round((el.classList.contains("is-out") ? 1 - o : o) * 1000) / 1000;
    }
    return null;
  };
  // Hit testing for occlusion with pointer-events forced on, in the same task (no frame is
  // painted with it, so nothing on screen changes).
  K.collect = () => {
    const pe = K.inject("*, *::before, *::after { pointer-events: auto !important; }");
    // Inert content is skipped by hit testing whatever its pointer-events (a closing tray is
    // inert while it still covers the page): lift inert for the same task too.
    const inert = [...document.querySelectorAll("[inert]")].map((e) => [e, e.getAttribute("inert")]);
    for (const [e] of inert) {
      K.inertTouched.add(e);
      e.removeAttribute("inert");
    }
    try {
      return collect();
    } finally {
      for (const [e, v] of inert) e.setAttribute("inert", v);
      K.eject(pe);
    }
  };

  /**
   * #31: why a collected item may not read in a later pair of shots: its element now (still in the
   * page, visibility, the opacity of it and its ancestors, the animations on that chain, how far
   * its box moved since it was collected). One line, for the log.
   */
  K.why = (i, box) => {
    const el = (K.lastEls || [])[i];
    if (!el) return "no element recorded";
    if (!el.isConnected) return "gone from the page";
    const st = getComputedStyle(el);
    let o = 1;
    const anims = [];
    for (let e = el; e && e.nodeType === 1; e = e.parentElement) {
      o *= +getComputedStyle(e).opacity;
      for (const a of e.getAnimations ? e.getAnimations() : [])
        anims.push(`${e.tagName.toLowerCase()}${e.classList[0] ? "." + e.classList[0] : ""}:${a.animationName || a.transitionProperty || (a.effect?.getKeyframes?.()[0] ? Object.keys(a.effect.getKeyframes()[0]).filter((k) => !/^(offset|easing|composite|computedOffset)$/.test(k)).join("+") : "waapi")} ${a.playState}`);
    }
    const r = el.getBoundingClientRect();
    const moved = box ? Math.round(Math.max(Math.abs(r.x - box.x), Math.abs(r.y - box.y))) : null;
    const parts = [`visibility ${st.visibility}`, `opacity ${Math.round(o * 1000) / 1000}`];
    if (moved > 2) parts.push(`moved ${moved}px`);
    if (r.width === 0 || r.height === 0) parts.push("empty box");
    if (anims.length) parts.push(`animating: ${anims.slice(0, 4).join(", ")}`);
    return parts.join(", ");
  };

  /**
   * The collected elements' computed ink and opacity, as one string. A stylesheet that lands
   * or a CSSOM write changes styles without a DOM mutation: if this differs before the first
   * shot and after the second, the frame is retaken.
   */
  K.inkSig = () =>
    (K.lastEls || [])
      .map((e) => {
        const s = getComputedStyle(e);
        // #31: and where it is (to the pixel). An item that slides between the two shots (the edit
        // overlay's chips settle into place over its first frames) reads its ink in one place and
        // its background in another: the pair is retaken.
        const r = e.getBoundingClientRect();
        return `${s.color}|${s.opacity}|${s.fill}|${s.visibility}|${Math.round(r.x)},${Math.round(r.y)}`;
      })
      .join(";");

  /**
   * Sideways scroll: the document wider than the viewport, and the widest element past its
   * right edge. The page's body clips sideways overflow (overflow-x: hidden), which hides the
   * scroll but cuts the content off instead, so a visible element past the edge fails too
   * (`cut`), even while scrollWidth equals the viewport.
   */
  K.overflow = () => {
    const vw = document.documentElement.clientWidth;
    const sw = document.documentElement.scrollWidth;
    let best = null;
    for (const el of document.body.querySelectorAll("*")) {
      const q = el.getBoundingClientRect();
      if (q.width === 0 || q.height === 0 || q.right <= vw + 0.5) continue;
      if (el.checkVisibility && !el.checkVisibility({ opacityProperty: true, visibilityProperty: true })) continue;
      // Inside a sideways scroller or a clipping box that ends in the viewport: not the page's problem.
      let clipped = false;
      for (let a = el.parentElement; a && a !== document.body; a = a.parentElement) {
        const s = getComputedStyle(a);
        if (s.overflowX !== "visible" && a.getBoundingClientRect().right <= vw + 0.5) {
          clipped = true;
          break;
        }
      }
      if (clipped) continue;
      const right = Math.round(q.right + window.scrollX);
      // The widest reach wins; on a tie the innermost element (it is the one that pushes).
      if (!best || right > best.right || (right === best.right && best.el.contains(el))) best = { el, right };
    }
    if (sw <= vw && !best) return { scrollWidth: sw, viewport: vw, culprit: null };
    return {
      scrollWidth: sw,
      viewport: vw,
      cut: sw <= vw,
      culprit: best ? { sel: shortSel(best.el), right: best.right, over: best.right - vw, text: (best.el.textContent || "").replace(/\s+/g, " ").trim().slice(0, 50) } : null,
    };
  };
})();
