// Round 24b (owner, B): the text's tone against the wallpaper it sits on, every painted frame.
// CDP screencast at 1440x900, CPU 4x, through: Focus -> Night, Night -> Focus (Alt+1, Alt+5),
// then on the Desktop: Four petals -> Four petals at night -> Four petals (the dock's picker).
// Frames go to OUT/frames with the action they follow; inkflip.py measures each frame.
// Usage: PORT=3411 MODE=css|gl [CPU=4] OUT=dir node inkflip.js
const { chromium } = require("playwright");
const fs = require("fs");
(async () => {
  const gl = process.env.MODE === "gl";
  const out = process.env.OUT || "/tmp/inkflip";
  fs.rmSync(out, { recursive: true, force: true });
  fs.mkdirSync(`${out}/frames`, { recursive: true });
  const b = await chromium.launch(gl ? { args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"] } : {});
  const c = await b.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1, colorScheme: "light" });
  const p = await c.newPage();
  // A probe per frame, just before paint (a ResizeObserver on a 1px box toggled each frame):
  // the headline's colour, the root's data-ink, and with WebGL the engine's crossfade.
  await c.addInitScript(() => {
    window.__ink = [];
    let k = 0;
    const box = document.createElement("div");
    box.style.cssText = "position:fixed;left:0;top:0;height:1px;width:1px;pointer-events:none;opacity:0";
    new ResizeObserver(() => {
      if (!window.__inkOn) return;
      const h = document.querySelector("#top .hi-title");
      const g = window.__kdGlass;
      const layers = [...document.querySelectorAll("#top .wall-in, #top .hero-custom-wall")].map((e) => `${e.classList.contains("wall-in") ? "w" : "p"}${e.classList.contains("is-out") ? "-out" : ""}:${(+getComputedStyle(e).opacity).toFixed(2)}`).join(" ");
      window.__ink.push({ glass: document.documentElement.dataset.glass, eff: window.__kdGlass ? window.__kdGlass.effective + "/" + window.__kdGlass.mode + "/" + window.__kdGlass.ready : null, t: performance.timeOrigin + performance.now(), c: h ? getComputedStyle(h).color : null, leg: h?.closest("[data-leg-ink]")?.dataset.legInk, ink: document.querySelector(".experience")?.dataset.ink, mix: g ? +g.mix.toFixed(3) : null, share: g ? +g.share.toFixed(3) : null, b: g ? g.sceneB : null, wall: g ? g.shownWall : null, layers });
    }).observe(box);
    const step = () => { if (!box.isConnected && document.body) document.body.appendChild(box); box.style.width = (k++ % 2) + 1 + "px"; requestAnimationFrame(step); };
    requestAnimationFrame(step);
  });
  await p.route("**/api.open-meteo.com/**", (x) => x.abort());
  await p.goto(`http://localhost:${process.env.PORT || 3411}/${gl ? "?glassdebug&glassguard=off" : "?nogl=1"}`, { waitUntil: "load" });
  await p.waitForTimeout(3000);
  // Warm: every Scene once, so the files are decoded (as after a short visit).
  for (const k of [1, 5, 0]) { await p.keyboard.press(`Alt+${k}`); await p.waitForTimeout(2000); }
  const glass = await p.evaluate(() => document.documentElement.dataset.glass);
  const boxes = await p.evaluate(() => {
    const r = (sel) => { const e = document.querySelector(sel); if (!e) return null; const b = e.getBoundingClientRect(); return [Math.round(b.left), Math.round(b.top), Math.round(b.right), Math.round(b.bottom)]; };
    return { head: r("#top .hi-title"), sub: r("#top .hc-sub") };
  });
  const cdp = await c.newCDPSession(p);
  await cdp.send("Emulation.setCPUThrottlingRate", { rate: +(process.env.CPU || 4) });
  const frames = [];
  let n = 0;
  let step = "start";
  cdp.on("Page.screencastFrame", async (f) => {
    const i = n++;
    fs.writeFileSync(`${out}/frames/f${String(i).padStart(4, "0")}.jpg`, Buffer.from(f.data, "base64"));
    frames.push({ i, t: f.metadata.timestamp * 1000, step });
    cdp.send("Page.screencastFrameAck", { sessionId: f.sessionId }).catch(() => {});
  });
  await p.evaluate(() => {
    window.__inkOn = true;
    // With ?glassdebug: the engine's ink callbacks, logged with the frame they run in.
    const g = window.__kdGlass;
    window.__eng = [];
    if (g) {
      const T = () => performance.timeOrigin + performance.now();
      const orig = g.whenPainted.bind(g);
      g.whenPainted = (pred, cb) => { window.__eng.push({ t: T(), e: "register", wall: g.shownWall.slice(-14), mix: +g.mix.toFixed(2) }); return orig(pred, (late) => { window.__eng.push({ t: T(), e: "fire", late, share: +g.share.toFixed(2) }); cb(late); }); };
      const oc = g.checkPainted.bind(g);
      g.checkPainted = () => { if (g.halfWaiters.size) window.__eng.push({ t: T(), e: "check", share: +g.share.toFixed(2), dt: g.lastDt | 0, preds: [...g.halfWaiters].map((w) => w.pred()).join() }); return oc(); };
    }
  });
  await cdp.send("Page.startScreencast", { format: "jpeg", quality: 92, everyNthFrame: 1 });
  await p.waitForTimeout(500);
  const go = async (name, fn, wait = 2500) => { step = name; await fn(); await p.waitForTimeout(wait); };
  await go("focus->night", async () => { await p.keyboard.press("Alt+1"); await p.waitForTimeout(2500); step = "focus->night"; await p.keyboard.press("Alt+5"); });
  await go("night->focus", () => p.keyboard.press("Alt+1"));
  await go("to desktop", () => p.keyboard.press("Alt+0"));
  const pick = async (re) => {
    await p.locator('button[aria-label^="Wallpaper:"]').first().click();
    await p.waitForTimeout(1200);
    await p.locator(`[aria-label^="${re}"]`).first().click();
  };
  await go("petals->night", () => pick("Four petals at night"), 3000);
  await p.keyboard.press("Escape");
  await p.waitForTimeout(800);
  await go("night->petals", () => pick("Four petals, the light"), 3000);
  await cdp.send("Page.stopScreencast");
  const probe = await p.evaluate(() => window.__ink);
  fs.writeFileSync(`${out}/engine.json`, JSON.stringify(await p.evaluate(() => window.__eng || [])));
  fs.writeFileSync(`${out}/probe.json`, JSON.stringify(probe));
  fs.writeFileSync(`${out}/meta.json`, JSON.stringify({ frames, boxes, glass, mode: gl ? "gl" : "css" }));
  console.log(JSON.stringify({ frames: frames.length, glass, boxes }));
  await b.close();
})();
