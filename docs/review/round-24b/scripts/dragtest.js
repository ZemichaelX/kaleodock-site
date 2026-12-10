// Round 24b (D6): dragging in the Edit overlay, the ways a person does it.
//  1. mouse, small steps (as a hand moves): a tray app into the dock, then a dock app to another slot;
//  2. the same with the page scrolled 120px first (the hero still in view);
//  3. with the WebGL glass on (MODE=gl);
//  4. touch (CDP touch events): long press on a tray app, drag into the dock.
// Also: after each drag, every app slot in the dock shows its icon (no empty slot).
// Usage: PORT=3411 [MODE=gl] node dragtest.js
const { chromium } = require("playwright");
(async () => {
  const gl = process.env.MODE === "gl";
  const b = await chromium.launch(gl ? { args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"] } : {});
  const results = [];
  const check = (n, ok, info = "") => { results.push(ok); console.log(`${ok ? "PASS" : "FAIL"}  ${n}${info ? `  (${info})` : ""}`); };
  const open = async (opts = {}) => {
    const c = await b.newContext({ viewport: { width: 1440, height: 900 }, ...opts });
    const p = await c.newPage();
    await p.route("**/api.open-meteo.com/**", (x) => x.abort());
    await p.goto(`http://localhost:${process.env.PORT || 3411}/${gl ? "?glassdebug&glassguard=off" : "?nogl=1"}`, { waitUntil: "load" });
    await p.waitForTimeout(2500);
    return { c, p };
  };
  const dockApps = (p) => p.evaluate(() => [...document.querySelectorAll('.kdock [data-k="app"]')].map((e) => e.getAttribute("data-dock-item")));
  const emptySlots = (p) => p.evaluate(() => [...document.querySelectorAll('.kdock [data-k="app"]')].filter((e) => { const img = e.querySelector("img, svg, span[style]"); const r = img?.getBoundingClientRect(); return !img || !r || r.width < 4 || getComputedStyle(img).visibility === "hidden" || +getComputedStyle(e.querySelector(".absolute") ?? e).opacity < 0.5; }).length);
  const center = async (loc) => { const r = await loc.boundingBox(); return { x: r.x + r.width / 2, y: r.y + r.height / 2 }; };
  const mouseDrag = async (p, from, to) => {
    await p.mouse.move(from.x, from.y);
    await p.mouse.down();
    for (let i = 1; i <= 24; i++) { await p.mouse.move(from.x + ((to.x - from.x) * i) / 24, from.y + ((to.y - from.y) * i) / 24); await p.waitForTimeout(16); }
    await p.waitForTimeout(150);
    await p.mouse.up();
    await p.waitForTimeout(700);
  };
  const run = async (label, scroll) => {
    const { c, p } = await open();
    if (scroll) { await p.mouse.wheel(0, scroll); await p.waitForTimeout(1200); }
    await p.locator('.kdock button:has-text("Edit")').first().click();
    await p.waitForTimeout(1200);
    const before = await dockApps(p);
    // A tray app not in the dock, dropped between the dock's first two apps.
    const tile = p.locator(".edit-tray .tray-tile:not(.is-in)").first();
    const name = (await tile.getAttribute("aria-label")).split(".")[0];
    const slots = p.locator('.kdock [data-k="app"]');
    const a = await slots.nth(0).boundingBox();
    const bb = await slots.nth(1).boundingBox();
    await mouseDrag(p, await center(tile), { x: (a.x + a.width + bb.x) / 2, y: a.y + a.height / 2 });
    const after = await dockApps(p);
    check(`${label}: tray app into the dock (mouse)`, after.length === before.length + 1, `${name}: ${before.length} -> ${after.length}`);
    // Reorder: the first app moved past the third.
    const s0 = await slots.nth(0).boundingBox();
    const s3 = await slots.nth(3).boundingBox();
    const first = after[0];
    await mouseDrag(p, { x: s0.x + s0.width / 2, y: s0.y + s0.height / 2 }, { x: s3.x + s3.width * 0.8, y: s3.y + s3.height / 2 });
    const re = await dockApps(p);
    check(`${label}: reorder in the dock (mouse)`, re[0] !== first && re.includes(first), `${first} now at ${re.indexOf(first)}`);
    check(`${label}: every dock slot shows its icon`, (await emptySlots(p)) === 0);
    await c.close();
  };
  await run(gl ? "webgl" : "css", 0);
  await run(gl ? "webgl, scrolled" : "css, scrolled", 120);
  // Touch: a long press, then the finger moves into the dock.
  {
    const { c, p } = await open({ hasTouch: true });
    await p.locator('.kdock button:has-text("Edit")').first().click();
    await p.waitForTimeout(1200);
    const before = await dockApps(p);
    const tile = p.locator(".edit-tray .tray-tile:not(.is-in)").first();
    const from = await center(tile);
    const s = await p.locator('.kdock [data-k="app"]').nth(1).boundingBox();
    const to = { x: s.x - 4, y: s.y + s.height / 2 };
    const cdp = await c.newCDPSession(p);
    const tp = (x, y) => [{ x, y, id: 1, radiusX: 4, radiusY: 4, force: 1 }];
    await cdp.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: tp(from.x, from.y) });
    await p.waitForTimeout(650);
    for (let i = 1; i <= 20; i++) { await cdp.send("Input.dispatchTouchEvent", { type: "touchMove", touchPoints: tp(from.x + ((to.x - from.x) * i) / 20, from.y + ((to.y - from.y) * i) / 20) }); await p.waitForTimeout(20); }
    await cdp.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
    await p.waitForTimeout(700);
    const after = await dockApps(p);
    check(`${gl ? "webgl" : "css"}: tray app into the dock (touch long press)`, after.length === before.length + 1, `${before.length} -> ${after.length}`);
    check(`${gl ? "webgl" : "css"}: touch: every dock slot shows its icon`, (await emptySlots(p)) === 0);
    await c.close();
  }
  await b.close();
  console.log(`${results.filter(Boolean).length}/${results.length} pass`);
})();
