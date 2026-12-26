/**
 * KD-120: after Paddle.js failed or hung once, a later Buy click must still open the checkout.
 * Paddle's CDN is replaced by the test: first it fails (or never answers), then it serves a stand-in
 * Paddle that records Checkout.open. Also the plain case: Paddle answers the first time.
 * Usage: node scripts/checkout/paddle-retry.mjs [base]   (a local or preview build: ?checkout=1)
 * Fails on #40 (1190bf6): after either outage the second click never opens the checkout.
 */
import { createRequire } from "node:module";
const { chromium } = createRequire(import.meta.url)("playwright");
const base = process.argv[2] || "http://localhost:3483";
const FAKE = `window.PaddleBillingV1 = { Initialized: false, Environment: { set() {} }, Initialize() { this.Initialized = true; window.__inits = (window.__inits || 0) + 1; }, Update() {}, Checkout: { open(o) { window.__opened = o; } } };`;
const browser = await chromium.launch({ args: ["--font-render-hinting=none"] });
let allOk = true;
for (const mode of ["ok", "fail", "hang"]) {
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  let state = mode; // first the outage, then Paddle answers
  let tries = 0;
  await page.route("https://cdn.paddle.com/**", (route) => {
    tries++;
    if (state === "fail") return route.abort("failed");
    if (state === "hang") return; // never answers
    return route.fulfill({ status: 200, contentType: "application/javascript", body: FAKE });
  });
  await page.goto(`${base}/?checkout=1`); await page.waitForTimeout(1500);
  const buy = page.locator("a, button").filter({ hasText: /^Buy, / }).filter({ visible: true }).first();
  await buy.scrollIntoViewIfNeeded();
  const t0 = Date.now();
  await buy.click();
  if (mode === "ok") await page.waitForFunction(() => !!window.__opened, null, { timeout: 15000 }).catch(() => {});
  else await page.waitForFunction(() => /didn.t load/i.test(document.body.innerText), null, { timeout: 20000 }).catch(() => {});
  const noted = mode === "ok" ? await page.evaluate(() => !!window.__opened) : await page.evaluate(() => /didn.t load/i.test(document.body.innerText));
  const after1 = Date.now() - t0;
  state = "ok";
  await page.waitForTimeout(300);
  if (mode === "ok") await page.evaluate(() => document.querySelector("[data-paddle-close], .paddle-frame")?.remove());
  await buy.scrollIntoViewIfNeeded();
  await buy.click({ force: mode === "ok" });
  await page.waitForFunction(() => !!window.__opened, null, { timeout: 15000 }).catch(() => {});
  const opened = await page.evaluate(() => ({ opened: !!window.__opened, price: window.__opened?.items?.[0]?.priceId ?? null, inits: window.__inits ?? 0, tags: document.querySelectorAll('script[src*="cdn.paddle.com"]').length }));
  const ok = noted && opened.opened;
  allOk &&= ok;
  console.log(`${ok ? "ok  " : "FAIL"} ${mode}: first click ${mode === "ok" ? "opened" : "noted \"didn't load\""} after ${after1} ms: ${noted}; Paddle answers, second click opens: ${opened.opened} (price ${opened.price}, initialized ${opened.inits}x, script tags ${opened.tags}, requests ${tries})`);
  await page.close();
}
await browser.close();
process.exit(allOk ? 0 : 1);
