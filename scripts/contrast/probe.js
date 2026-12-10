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
 *              line boxes (clipped by the viewport and overflow ancestors, occluded parts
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
  const vnow = () => (K.frozen ? K.frozenAt : realNow()) - K.frozenTotal;
  try {
    performance.now = vnow;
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
        if (K.frozen) held.set(id, cb);
        else cb(t - K.frozenTotal);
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
  window.setTimeout = (fn, ms, ...args) => {
    if (typeof fn !== "function") return st(fn, ms, ...args);
    const id = st(() => {
      if (K.frozen) heldT.set(id, () => fn(...args));
      else fn(...args);
    }, ms);
    return id;
  };
  window.clearTimeout = (id) => {
    heldT.delete(id);
    ct(id);
  };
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
    for (const a of K.paused) a.pause();
    K.videos = [...document.querySelectorAll("video")].filter((v) => !v.paused);
    for (const v of K.videos) v.pause();
    return K.mut;
  };
  K.thaw = () => {
    if (!K.frozen) return;
    K.frozenTotal += realNow() - K.frozenAt;
    K.frozen = false;
    for (const a of K.paused) {
      try {
        if (a.playState === "paused") a.play();
      } catch {}
    }
    K.paused = [];
    for (const v of K.videos) v.play().catch(() => {});
    K.videos = [];
    for (const [id, cb] of held) schedule(id, cb);
    held.clear();
    const due = [...heldT.values()];
    heldT.clear();
    for (const f of due) st(f, 0);
  };
  K.now = vnow;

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
      text-shadow: none !important; caret-color: transparent !important;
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
  // animation) and the Windows mark on the Start button.
  const LOGOS = 'svg.fan-intro, a[aria-label="Kaleo Dock home"] svg, button[aria-label="Start"] svg';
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
    return null;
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
    const chain = (el) => {
      let o = 1;
      let blend = false;
      for (let e = el; e && e.nodeType === 1; e = e.parentElement) {
        const s = cs(e);
        o *= +s.opacity;
        if (s.mixBlendMode !== "normal" || (s.filter !== "none" && !/^drop-shadow/.test(s.filter))) blend = true;
      }
      return { o, blend };
    };
    const clip = (el) => {
      const r = { l: 0, t: 0, r: vw, b: vh };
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
        if (s.position === "fixed") break;
      }
      return r;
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
    const items = [];
    const els = [];
    const excluded = { hidden: 0, faded: 0, offscreen: 0, occluded: 0 };
    const visible = (el) => {
      const s = cs(el);
      if (s.visibility !== "visible" || s.display === "none") return false;
      if (el.checkVisibility && !el.checkVisibility({ contentVisibilityAuto: true, visibilityProperty: true })) return false;
      return true;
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
      const { o, blend } = chain(el);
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
        ink,
        opacity: Math.round(o * 1000) / 1000,
        pixelInk: blend || clipText,
        ...st,
        required: st.display ? 3 : 4.5,
      });
    }
    // Text fields: their value or placeholder.
    for (const el of document.querySelectorAll("input:not([type=hidden]):not([type=checkbox]):not([type=radio]):not([type=range]):not([type=color]), textarea")) {
      if (!visible(el) || !(el.value || el.placeholder)) continue;
      const { o } = chain(el);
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
      items.push({ kind: "text", sel: shortSel(el) + (ph ? "::placeholder" : ""), text: (el.value || el.placeholder).slice(0, 60), boxes: [b], ink, opacity: Math.round(o * 1000) / 1000, pixelInk: false, ...st, required: st.display ? 3 : 4.5 });
    }
    // Icons: glyph icons (inline svg; the Fluent system icons are inline svg) inside a
    // control, 6 to 48 px. Images are not glyphs: they are the apps' own logos (the dock's
    // app icons, brand marks, exempt like any logotype) and wallpaper thumbnails.
    const icons = [...document.querySelectorAll("svg")].filter((e) => {
      if (e.parentElement && e.parentElement.closest("svg")) return false;
      if (e.matches(LOGOS)) return false;
      return !!e.closest(CONTROL);
    });
    for (const el of icons) {
      const q = el.getBoundingClientRect();
      if (q.width < 6 || q.height < 6 || q.width > 48 || q.height > 48) continue;
      if (!visible(el)) continue;
      const { o, blend } = chain(el);
      if (o < 0.1) continue;
      const b = cut(q, clip(el));
      if (!b) continue;
      if (!visibleAt(el, b)) continue;
      // A one-colour icon (a Fluent icon: every shape filled or stroked with currentColor) has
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
      const ctl = el.closest(CONTROL);
      els.push(el);
      items.push({
        kind: "icon",
        sel: shortSel(el),
        text: (ctl.getAttribute("aria-label") || ctl.textContent || "").replace(/\s+/g, " ").trim().slice(0, 60),
        boxes: [b],
        ink,
        opacity: Math.round(o * 1000) / 1000,
        pixelInk: blend || !ink,
        px: Math.round(Math.max(q.width, q.height)),
        weight: 0,
        display: true,
        required: 3,
      });
    }
    K.lastEls = els;
    return { items, excluded, scrollY: Math.round(window.scrollY), t: Math.round(vnow()), vw, vh };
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
   * The collected elements' computed ink and opacity, as one string. A stylesheet that lands
   * or a CSSOM write changes styles without a DOM mutation: if this differs before the first
   * shot and after the second, the frame is retaken.
   */
  K.inkSig = () =>
    (K.lastEls || [])
      .map((e) => {
        const s = getComputedStyle(e);
        return `${s.color}|${s.opacity}|${s.fill}|${s.visibility}`;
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
