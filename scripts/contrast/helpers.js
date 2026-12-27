// In-page helpers that need the probe (probe.js); added after it once per page (run.mjs,
// scripts/ink-order.mjs).
(() => {
  const K = window.__kdc;
  const st = K.realSetTimeout;
  // Run the page for ms of its own time, then freeze at the start of the next frame. On a
  // slow, throttled page a frame can take longer than ms: then every frame is a sample.
  // Round 25b: it freezes in a task after the frame, not inside the frame's animation
  // callbacks. Frozen from inside them, the page's own callbacks for that frame (which run after
  // ours) were held while its CSS animations had already moved on: a picture no screen ever
  // shows (a wallpaper layer at full opacity with the ink its callback was about to change).
  K.runFor = (ms) => new Promise((r) => {
    // #31: a slow runner frame counts as one 60 Hz frame (probe.js, K.onFrame), so it can't carry
    // a fade past every sample.
    K.cap(true);
    K.thaw();
    const t0 = K.now();
    let done = false;
    const stop = () => { if (done) return; done = true; st(() => { K.onFrame(null); K.freeze(); K.cap(false); r(K.now()); }, 0); };
    const tick = (t) => { if (done) return; K.onFrame(t); if (K.now() - t0 >= ms) stop(); else K.realRaf(tick); };
    K.realRaf(tick);
    st(stop, ms * 4 + 1000);
  });
  K.runUntilQuiet = ({ min, quiet, max }) => new Promise((r) => {
    K.cap(false);
    K.thaw();
    const t0 = performance.now();
    let last = K.mut, lastAt = t0;
    const tick = () => {
      const now = performance.now();
      if (K.mut !== last) { last = K.mut; lastAt = now; }
      if ((now - t0 >= min && now - lastAt >= quiet) || now - t0 >= max) { K.freeze(); r(Math.round(now - t0)); }
      else st(tick, 50);
    };
    st(tick, 50);
  });
  K.scrollTo = (y) => {
    const l = window.__lenis;
    if (l && l.scrollTo) l.scrollTo(y, { immediate: true, force: true });
    window.scrollTo({ top: y, left: 0, behavior: "instant" });
    return Math.round(window.scrollY);
  };
})();
