// Round 24b (C): Try it with the hero's dock. Clicks through the tour's own dock by hand (no
// scripted cursor): an app launch, the song, the timer, the tray (Control Center, Wi-Fi off shows
// on the tray's tile), Edit (add Figma and the Clock, Size L), and screenshots each state.
// Usage: PORT=3413 SIZE=1440x900 OUT=dir TAG=after node tour.js
const { chromium } = require("playwright");
(async () => {
  const [w, h] = (process.env.SIZE || "1440x900").split("x").map(Number);
  const out = process.env.OUT || "/tmp/docks";
  const tag = process.env.TAG || "tour";
  require("fs").mkdirSync(out, { recursive: true });
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: w, height: h } });
  const errors = [];
  p.on("pageerror", (e) => errors.push(String(e)));
  await p.route("**/api.open-meteo.com/**", (x) => x.abort());
  await p.goto(`http://localhost:${process.env.PORT || 3413}/?nogl=1`, { waitUntil: "load" });
  await p.waitForTimeout(2000);
  const sTop = await p.evaluate(() => document.getElementById("try").getBoundingClientRect().top + scrollY);
  for (let y = 0; y < sTop; y += h / 2) {
    await p.evaluate((v) => window.scrollTo(0, v), y);
    await p.waitForTimeout(100);
  }
  await p.evaluate((v) => window.scrollTo(0, v), sTop);
  await p.waitForTimeout(1500);
  // Stop the scripted cursor: the pause button in the chapter bar, if it's playing.
  const pause = p.locator('#try button[aria-label*="ause"]').first();
  if (await pause.count()) await pause.click().catch(() => {});
  await p.waitForTimeout(500);
  const shot = async (name) => {
    const frame = p.locator("#try .kd-face").first().locator("xpath=ancestor::*[contains(@class,'overflow-hidden')][1]");
    const el = (await frame.count()) ? frame : p.locator("#try");
    await el.screenshot({ path: `${out}/try-${name}-${tag}-${w}x${h}.jpg`, type: "jpeg", quality: 82 }).catch((e) => console.log(name, String(e).split("\n")[0]));
  };
  const click = async (sel, label) => {
    const el = p.locator(`#try ${sel}`).first();
    if (!(await el.count())) return console.log(`missing ${label}`);
    await el.click({ timeout: 3000 }).catch((e) => console.log(label, String(e).split("\n")[0]));
    await p.waitForTimeout(700);
  };
  const report = async (label) => {
    const r = await p.evaluate(() => {
      const d = document.querySelector("#try .kd-face");
      if (!d) return null;
      const rect = d.getBoundingClientRect();
      return {
        dock: [Math.round(rect.left), Math.round(rect.right), Math.round(rect.height)],
        apps: [...d.querySelectorAll("[data-demo^='app-']")].map((e) => e.dataset.demo.slice(4)),
        chips: [...d.querySelectorAll(".dock-chip")].length,
        wifi: d.querySelector("[data-tile='wifi'], [aria-label^='Wi-Fi']")?.getAttribute("aria-label") ?? null,
        cc: !!document.querySelector("#try [data-demo='cc']"),
        editing: d.querySelector("[data-demo='edit']")?.getAttribute("aria-pressed"),
        island: document.querySelector("#try .isl, #try [data-demo='island']")?.textContent?.slice(0, 40) ?? null,
        overflow: rect.right > (d.closest(".overflow-hidden")?.getBoundingClientRect().right ?? 1e9) + 1,
      };
    });
    console.log(label, JSON.stringify(r));
  };
  await report("start");
  await shot("start");
  await click("[data-demo='app-chrome'], [data-demo^='app-']", "launch");
  await report("launched");
  await click("[data-demo='w-music']", "music");
  await click("[data-demo='w-timer']", "timer");
  await p.waitForTimeout(1500);
  await report("music+timer");
  await shot("music-timer");
  await click("[data-demo='status']", "status");
  await report("cc open");
  await click("[data-demo='cc'] [aria-label='Wi-Fi']", "wifi off");
  await report("wifi off");
  await shot("cc");
  await click("[data-demo='status']", "status close");
  await click("[data-demo='edit']", "edit");
  await click("[data-demo='tray-app-figma']", "add figma");
  await click("[data-demo='tray-widget-clock']", "add clock");
  await report("editing");
  await shot("edit");
  const L = p.locator("#try [role='radio']").getByText('L', { exact: true }).first();
  if (await L.count()) {
    await L.click().catch(() => {});
    await p.waitForTimeout(700);
  }
  await click("[data-demo='done']", "done");
  await report("size L, done");
  await shot("size-l");
  if (errors.length) console.log("errors:", errors.slice(0, 5).join("\n"));
  await b.close();
})();
