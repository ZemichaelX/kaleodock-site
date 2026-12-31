/**
 * Counting visits (src/lib/count.ts), end to end against a stand-in Amplitude. Needs a build made
 * with AMPLITUDE_API_KEY set (any text), and playwright.
 *   AMPLITUDE_API_KEY=test npx next build && node scripts/count/count.mjs
 * --off: the same page from a build without the key must send nothing.
 */
import { spawn } from "node:child_process";
import { createServer } from "node:http";
import { chromium } from "playwright";

const OFF = process.argv.includes("--off");
const PORT = 3491;
const SITE = `http://localhost:${PORT}`;
const got = [];
let mode = "ok";
const amp = createServer((req, res) => {
  let b = "";
  req.on("data", (c) => (b += c));
  req.on("end", () => {
    if (mode === "hang") return;
    const j = JSON.parse(b);
    got.push({ n: j.events.length, key: j.api_key, raw: b });
    seen.push(...j.events);
    res.writeHead(200).end("{}");
  });
});
const seen = [];
await new Promise((r) => amp.listen(3492, r));
const site = spawn("npx", ["next", "start", "-p", String(PORT)], {
  env: { ...process.env, ...(OFF ? { AMPLITUDE_API_KEY: "" } : { AMPLITUDE_API_KEY: "test-key" }), KD_TEST_AMPLITUDE_API: "http://localhost:3492" },
  stdio: "ignore",
  detached: true,
});
for (let i = 0; i < 60; i++) {
  if (await fetch(SITE).then((r) => r.ok, () => false)) break;
  await new Promise((r) => setTimeout(r, 500));
}

let bad = 0;
const ok = (name, pass, more = "") => {
  if (!pass) bad++;
  console.log(`${pass ? "ok  " : "FAIL"} ${name}${more ? ` (${more})` : ""}`);
};
const browser = await chromium.launch({ executablePath: process.env.KD_CHROME });
async function visit(path, fn, { init, headers, ...opts } = {}) {
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, extraHTTPHeaders: headers, ...opts });
  await ctx.addInitScript(() => (window.__kdCount = true));
  if (init) await ctx.addInitScript(init);
  const page = await ctx.newPage();
  const calls = [];
  const errors = [];
  page.on("request", (r) => calls.push(r.url()));
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto(SITE + path, { waitUntil: "load" });
  await page.waitForTimeout(800);
  await fn?.(page, ctx);
  const store = await page.evaluate(() => JSON.stringify([{ ...localStorage }, { ...sessionStorage }, document.cookie])).catch(() => "");
  const cookies = await ctx.cookies();
  await page.goto("about:blank");
  await new Promise((r) => setTimeout(r, 1200));
  await ctx.close();
  return { calls, errors, store, cookies, count: calls.filter((u) => u.includes("/api/count")).length };
}
const names = () => seen.map((e) => e.event_type);

try {
  if (OFF) {
    const v = await visit("/", (p) => p.mouse.wheel(0, 3000));
    ok("no key: no request", v.count === 0 && got.length === 0);
  } else {
    // A visit from X, through the home page.
    const v = await visit("/?ref=x&secret=abc", async (p) => {
      await p.keyboard.press("Alt+3");
      await p.waitForTimeout(500);
      for (let i = 0; i < 60; i++) {
        await p.mouse.wheel(0, 500);
        await p.waitForTimeout(120);
      }
      const q = p.locator("[data-count-question][aria-expanded=false]").first();
      await q.scrollIntoViewIfNeeded();
      await q.click();
      await p.waitForTimeout(400);
      // Pricing's and the footer's (the hero is inert while it's off the screen).
      for (const at of [1, 2]) {
        const mail = p.locator('input[type="email"]').nth(at);
        await mail.scrollIntoViewIfNeeded();
        await mail.fill("someone@example");
        await mail.press("Enter");
        await p.waitForTimeout(400);
      }
      await p.locator('footer a[href="/privacy"]').first().click();
      await p.waitForURL("**/privacy");
      await p.waitForTimeout(600);
    });
    const n = names();
    console.log("     trail:", seen.map((e) => `${e.event_type}${e.event_properties.section || e.event_properties.scene || e.event_properties.question || e.event_properties.to ? `: ${e.event_properties.section || e.event_properties.scene || e.event_properties.question || e.event_properties.to}` : ""}`).join(" > "));
    ok("pages", n.filter((x) => x === "Page Viewed").length === 2);
    ok("sections", new Set(seen.filter((e) => e.event_type === "Section Reached").map((e) => e.event_properties.section)).size >= 8);
    ok("Scene by key", seen.some((e) => e.event_type === "Scene Switched" && e.event_properties.how === "key"));
    ok("question", n.includes("Question Opened"));
    ok("signup, without the address", n.filter((x) => x === "Signup Failed").length === 2);
    ok("link", seen.some((e) => e.event_type === "Link Clicked" && e.event_properties.to === "/privacy" && e.event_properties.place === "footer"));
    ok("end, once, where it ended", n.filter((x) => x === "Visit Ended").length === 1 && seen.at(-1).event_properties.page === "/privacy" && seen.at(-1).event_properties.section === "page");
    ok("one visit, one session", new Set(seen.map((e) => e.device_id)).size === 1 && new Set(seen.map((e) => e.session_id)).size === 1);
    ok("each event once", new Set(seen.map((e) => e.insert_id)).size === seen.length);
    ok("source, no query", seen.every((e) => e.event_properties.source === "x") && !JSON.stringify(seen).includes("secret"));
    ok("at most 10 a request", got.every((g) => g.n <= 10));
    ok("no email, no address", !got.some((g) => /@|"ip"|127\.0\.0\.1|::1/.test(g.raw)));
    ok("nothing but our server", !v.calls.some((u) => /amplitude/.test(u)));
    ok("no cookie", v.cookies.length === 0);
    ok("no storage for it", !v.store.includes(seen[0]?.device_id ?? "none"));
    ok("no page error", v.errors.length === 0, v.errors.join("; "));

    seen.length = got.length = 0;
    await visit("/widgets", async (p) => {
      await p.locator(".wpg-cats button").nth(2).click();
      await p.waitForTimeout(800);
      await p.locator(".wpg-search input").fill("private words");
      await p.waitForTimeout(500);
    });
    ok("widget category", names().includes("Widget Category Opened"));
    ok("search words stay on the page", !got.some((g) => g.raw.includes("private")));

    seen.length = got.length = 0;
    const gpc = await visit("/", (p) => p.keyboard.press("Alt+3"), { init: () => Object.defineProperty(navigator, "globalPrivacyControl", { value: true }) });
    ok("Global Privacy Control: no request", gpc.count === 0 && !got.length);
    const dnt = await visit("/", (p) => p.keyboard.press("Alt+3"), { init: () => Object.defineProperty(navigator, "doNotTrack", { value: "1" }) });
    ok("Do Not Track: no request", dnt.count === 0 && !got.length);

    // The door itself.
    const id = "0b5f1e52-3c1a-4c55-9d2e-0a1b2c3d4e5f";
    const body = (events, more = {}) => JSON.stringify({ visit: id, start: Date.now(), source: "x", device: "desktop", windows: "yes", events, ...more });
    const e = (n, v = {}, more = {}) => ({ n, p: "/", ago: 0, seq: 0, v, ...more });
    const post = async (b, headers = {}) => {
      seen.length = 0;
      const r = await fetch(`${SITE}/api/count`, { method: "POST", body: b, headers });
      await new Promise((r2) => setTimeout(r2, 250));
      return [r.status, seen.length];
    };
    const drops = {
      "unknown event": body([e("Password Typed")]),
      "free text": body([e("Section Reached", { section: "me@mail.com" })]),
      "extra value": body([e("Page Viewed", { email: "a" })]),
      "unknown page": body([e("Page Viewed", {}, { p: "/x?y=1" })]),
      "prototype name": body([e("toString")]),
      "bad visit": body([e("Page Viewed")], { visit: "me" }),
      "not JSON": "{",
      null: "null",
      "too big": body([e("Page Viewed")], { pad: "x".repeat(9000) }),
    };
    for (const [k, b] of Object.entries(drops)) {
      const [s, c] = await post(b);
      ok(`drops: ${k}`, s === 204 && c === 0, `${s}, ${c}`);
    }
    ok("takes a good one, with the country", (await post(body([e("Page Viewed")]), { "x-vercel-ip-country": "ET" }))[1] === 1 && seen[0].country === "ET");
    ok("another site's page", (await post(body([e("Page Viewed")]), { origin: "https://example.com" }))[1] === 0);
    ok("Sec-GPC header", (await post(body([e("Page Viewed")]), { "sec-gpc": "1" }))[1] === 0);

    mode = "hang";
    const t = Date.now();
    const r = await fetch(`${SITE}/api/count`, { method: "POST", body: body([e("Page Viewed")]) });
    ok("Amplitude not answering: the page isn't kept waiting", r.status === 204 && Date.now() - t < 500, `${Date.now() - t} ms`);
  }
} finally {
  await browser.close();
  process.kill(-site.pid);
  amp.closeAllConnections();
  amp.close();
}
console.log(bad ? `${bad} failed` : "all good");
process.exit(bad ? 1 : 0);
