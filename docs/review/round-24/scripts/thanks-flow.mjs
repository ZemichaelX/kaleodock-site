// Round 24: the purchase flow end to end on a local build, without Paddle's servers.
//
// - A local Postgres (the licenses table from db/migrations).
// - A mock for the Paddle API (transactions, customers), Loops transactional, and the
//   installer download (KD_TEST_PADDLE_API / KD_TEST_LOOPS_API, ignored by production builds).
// - A stand-in for Paddle.js served in place of cdn.paddle.com: Checkout.open records what
//   the site asked for and answers with checkout.completed, as the overlay does.
// - The transaction.completed webhook, signed with the test secret.
//
// Build with NEXT_PUBLIC_DOWNLOAD_URL=http://127.0.0.1:4011/download/KaleoDockSetup.exe, start
// `next start` with the server variables below, then:
//   BASE=http://localhost:3411 DATABASE_URL=... SECRET=<webhook secret> KEY_SECRET=<base64> node thanks-flow.mjs
import http from "node:http";
import crypto from "node:crypto";
import { createRequire } from "node:module";
import pg from "pg";

const require = createRequire(import.meta.url);
const { chromium } = require("playwright");
const BASE = process.env.BASE, SECRET = process.env.SECRET, OUT = process.env.OUT || ".";
const db = new pg.Client({ connectionString: process.env.DATABASE_URL });
await db.connect();
const results = [];
const check = (name, ok, info = "") => { results.push(!!ok); console.log(`${ok ? "PASS" : "FAIL"}  ${name}${info ? `  (${info})` : ""}`); };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const LAUNCH = "pri_01m8k0xd1dm24hmqqrntvbybh4";
const OTHER = "pri_01other0000000000000000000";
const id = (n) => `txn_01r24test${String(n).padStart(17, "0")}`;
const TX = {
  ours: id(1), // paid; the webhook comes later
  billed: id(2), // payment going through
  foreign: id(3), // completed, another product's price
  missing: id(4), // Paddle says 404
  browser: id(5), // the one the stand-in checkout completes
  late: id(6), // paid, the webhook never comes (the email fallback)
  refunded: id(7),
};
const txns = new Map([
  [TX.ours, { status: "completed", price: LAUNCH }],
  [TX.billed, { status: "billed", price: LAUNCH }],
  [TX.foreign, { status: "completed", price: OTHER }],
  [TX.browser, { status: "completed", price: LAUNCH }],
  [TX.late, { status: "completed", price: LAUNCH }],
  [TX.refunded, { status: "completed", price: LAUNCH }],
]);

// ---- the mock: Paddle API, Loops, the installer ----
const emails = [], paddleCalls = [];
let downloads = 0, downloadFails = false;
const mock = http.createServer((req, res) => {
  let body = "";
  req.on("data", (c) => (body += c));
  req.on("end", () => {
    const json = (code, data) => { res.writeHead(code, { "content-type": "application/json" }); res.end(JSON.stringify(data)); };
    if (req.method === "GET" && req.url.startsWith("/transactions/")) {
      const txn = decodeURIComponent(req.url.split("/")[2]);
      paddleCalls.push({ txn, auth: req.headers.authorization });
      const t = txns.get(txn);
      if (!t) return json(404, { error: { type: "request_error", code: "not_found" } });
      return json(200, { data: { id: txn, status: t.status, items: [{ price: { id: t.price }, quantity: 1 }] } });
    }
    if (req.method === "GET" && req.url.startsWith("/customers/")) return json(200, { data: { id: req.url.split("/")[2], email: "buyer@example.com" } });
    if (req.method === "POST" && req.url === "/api/v1/transactional") { emails.push(JSON.parse(body)); return json(200, { success: true }); }
    if (req.method === "GET" && req.url.startsWith("/download/")) {
      downloads += 1;
      if (downloadFails) { res.writeHead(502, { "content-type": "text/html" }); return res.end("<h1>Bad gateway</h1>"); }
      res.writeHead(200, { "content-type": "application/octet-stream", "content-disposition": 'attachment; filename="KaleoDockSetup.exe"' });
      return res.end(Buffer.alloc(1024, 0));
    }
    res.writeHead(404); res.end();
  });
}).listen(4011);

const sign = (raw) => { const ts = Math.floor(Date.now() / 1000); return `ts=${ts};h1=${crypto.createHmac("sha256", SECRET).update(`${ts}:${raw}`).digest("hex")}`; };
const webhook = async (txn) => {
  const raw = JSON.stringify({ event_id: `evt_${txn}`, event_type: "transaction.completed", data: { id: txn, status: "completed", customer_id: "ctm_r24test", currency_code: "USD", items: [{ price: { id: LAUNCH }, quantity: 1 }], details: { totals: { total: "699" } } } });
  return (await fetch(`${BASE}/api/paddle/webhook`, { method: "POST", headers: { "content-type": "application/json", "paddle-signature": sign(raw) }, body: raw })).status;
};
// Each API check from its own caller address, so the per-caller limit doesn't mix tests.
let ip = 10;
const key = async (txn, from = `10.0.0.${ip++}`) => {
  const r = await fetch(`${BASE}/api/license/key?txn=${encodeURIComponent(txn)}`, { headers: { "x-real-ip": from } });
  return { status: r.status, body: await r.json(), cache: r.headers.get("cache-control") };
};
// An independent copy of deriveKey (src/lib/server/license.ts).
const derive = (txn) => {
  let n = BigInt(`0x${crypto.createHmac("sha256", Buffer.from(process.env.KEY_SECRET, "base64")).update(`sandbox:${txn}`).digest().subarray(0, 16).toString("hex")}`);
  const A = "23456789ABCDEFGHJKMNPQRSTVWXYZ"; let c = "";
  for (let i = 0; i < 16; i++) { c += A[Number(n % 30n)]; n /= 30n; }
  return `KD-${c.slice(0, 4)}-${c.slice(4, 8)}-${c.slice(8, 12)}-${c.slice(12, 16)}`;
};

await db.query("delete from activations; delete from licenses");

// ---- 1. The key lookup route ----
console.log("\n# /api/license/key");
let r = await key("not-a-txn");
check("a malformed ID gets nothing (404)", r.status === 404 && !r.body.key);
r = await key(TX.missing);
check("a transaction Paddle doesn't know gets nothing (404)", r.status === 404 && !r.body.key);
r = await key(TX.foreign);
check("a completed transaction for another product gets nothing (404)", r.status === 404 && !r.body.key);
r = await key(TX.billed);
check("a transaction still being paid is pending (202)", r.status === 202 && r.body.status === "pending");
r = await key(TX.ours);
check("paid, before the webhook: pending (202), no key", r.status === 202 && !r.body.key);
check("answers are never cached", r.cache === "no-store", r.cache);
check("the route asked Paddle with the server's API key", paddleCalls.some((c) => c.txn === TX.ours && c.auth === "Bearer pdl_sdbx_apikey_r24test"));
check("webhook stores the license (200)", (await webhook(TX.ours)) === 200);
r = await key(TX.ours);
check("after the webhook: the key (200)", r.status === 200 && r.body.key === derive(TX.ours), r.body.key);
const stored = (await db.query("select key_hash from licenses where paddle_transaction_id = $1", [TX.ours])).rows[0];
check("only the key's hash is stored", stored && !JSON.stringify(stored).includes(r.body.key));
const mail = emails.find((e) => e.dataVariables?.licenseKey === derive(TX.ours));
check("the license email carries licenseKey and downloadUrl", mail && mail.dataVariables.downloadUrl === "http://127.0.0.1:4011/download/KaleoDockSetup.exe", mail && JSON.stringify(Object.keys(mail.dataVariables)));
await webhook(TX.refunded);
await db.query("update licenses set revoked_at = now() where paddle_transaction_id = $1", [TX.refunded]);
r = await key(TX.refunded);
check("a refunded purchase: no key (410)", r.status === 410 && !r.body.key);
const before = paddleCalls.length;
await key(TX.ours); await key(TX.ours);
check("a verified transaction isn't asked of Paddle again", paddleCalls.length === before);
let limited = 0;
for (let i = 0; i < 45; i++) if ((await key("txn_bad", "10.9.9.9")).status === 429) limited += 1;
check("one caller is rate limited (40 a minute)", limited === 5, `${limited} of 45 refused`);
const probe = `txn_${"01r24probe".padEnd(26, "0")}`; // unknown to Paddle
limited = 0;
for (let i = 0; i < 35; i++) if ((await key(probe)).status === 429) limited += 1;
check("one transaction is rate limited across callers (30 a minute)", limited === 5, `${limited} of 35 refused`);

// ---- 2. In the browser: Get the app -> overlay -> /thanks -> download + key ----
console.log("\n# Browser");
const browser = await chromium.launch();
const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, acceptDownloads: true });
const opened = [];
await ctx.exposeBinding("__kdOpened", (_s, o) => opened.push(o));
// Paddle.js stand-in: the calls @paddle/paddle-js makes, and checkout.completed on open.
await ctx.route("https://cdn.paddle.com/**", (route) => route.fulfill({ contentType: "application/javascript", body: `
  window.PaddleBillingV1 = { Initialized: false, Environment: { set(e) { window.__kdEnv = e; } },
    Initialize(o) { this.Initialized = true; this._o = o; }, Update(o) { Object.assign(this._o, o); },
    Checkout: { open(o) { window.__kdOpened({ env: window.__kdEnv, items: o.items, settings: o.settings });
      setTimeout(() => window.PaddleBillingV1._o.eventCallback({ name: "checkout.completed", data: { transaction_id: ${JSON.stringify(TX.browser)}, customer: { email: "buyer@example.com" } } }), 300); } } };` }));
const page = await ctx.newPage();
const dl = [];
page.on("download", (d) => dl.push(d.suggestedFilename()));
await page.goto(`${BASE}/?checkout=1`, { waitUntil: "load" });
const buy = page.locator('a:has-text("Get the app"):visible').first();
check("Get the app shows with ?checkout=1", await buy.waitFor({ state: "visible", timeout: 10000 }).then(() => true, () => false));
await buy.click();
await page.waitForURL(/\/thanks\?/, { timeout: 15000 });
const url = new URL(page.url());
check("checkout.completed goes to /thanks?txn=<id>", url.searchParams.get("txn") === TX.browser, url.pathname + url.search);
check("the overlay opened with the sandbox launch price", opened[0]?.env === "sandbox" && opened[0]?.items?.[0]?.priceId === LAUNCH, JSON.stringify(opened[0]));
await sleep(2500);
check("the download started on its own", dl.includes("KaleoDockSetup.exe") && downloads === 1, `${downloads} request(s)`);
check("the page stayed on /thanks", new URL(page.url()).pathname === "/thanks");
const box = page.locator(".thx-key-box");
check("before the webhook: Getting your key", /Getting your key/.test(await box.innerText()));
await sleep(2000);
await webhook(TX.browser);
await page.waitForFunction(() => /^KD-/.test(document.querySelector(".thx-key-box")?.textContent ?? ""), null, { timeout: 8000 }).catch(() => {});
check("the key appears once the webhook lands (polling)", (await box.innerText()).trim() === derive(TX.browser), await box.innerText());
await ctx.grantPermissions(["clipboard-read", "clipboard-write"], { origin: BASE });
await page.getByRole("button", { name: /^Copy/ }).click();
check("Copy puts the key on the clipboard", (await page.evaluate(() => navigator.clipboard.readText())) === derive(TX.browser));
check("the button says Copied", /Copied/.test(await page.getByRole("button", { name: /Copied/ }).innerText()));
await page.screenshot({ path: `${OUT}/thanks-flow-key-1440.png` });
await page.reload({ waitUntil: "load" });
await sleep(1500);
check("a reload doesn't start the download again", downloads === 1, `${downloads} request(s)`);
const again = page.getByRole("link", { name: /Download again/ });
check("Download again links to the installer", (await again.getAttribute("href")) === "http://127.0.0.1:4011/download/KaleoDockSetup.exe");
check("no button in the nav on /thanks", (await page.locator(".topnav a.btn-primary, .topnav button.btn-primary").count()) === 0);

// The webhook never comes: after about 30 s, the email line.
const p2 = await ctx.newPage();
const t0 = Date.now();
await p2.goto(`${BASE}/thanks?txn=${TX.late}&checkout=1`, { waitUntil: "load" });
await p2.waitForFunction(() => /on its way by email/.test(document.querySelector(".thx-key")?.textContent ?? ""), null, { timeout: 45000 }).catch(() => {});
const secs = (Date.now() - t0) / 1000;
check("no key in time: Your key is on its way by email.", /Your key is on its way by email\./.test(await p2.locator(".thx-key").innerText()), `after ${secs.toFixed(1)} s`);
check("it gave up after about 30 s", secs > 28 && secs < 40);
await p2.screenshot({ path: `${OUT}/thanks-flow-email-1440.png` });
// A transaction that isn't ours: the email line at once, no key.
await p2.goto(`${BASE}/thanks?txn=${TX.foreign}&checkout=1`, { waitUntil: "load" });
await p2.waitForFunction(() => /on its way by email/.test(document.querySelector(".thx-key")?.textContent ?? ""), null, { timeout: 8000 }).catch(() => {});
check("another product's transaction: no key shown", /on its way by email/.test(await p2.locator(".thx-key").innerText()) && !/KD-/.test(await p2.locator(".thx-key").innerText()));
// The installer link fails: the page (and the key) stays.
downloadFails = true;
const p3 = await (await browser.newContext({ viewport: { width: 1440, height: 900 } })).newPage();
const n0 = downloads;
await p3.goto(`${BASE}/thanks?txn=${TX.ours}&checkout=1`, { waitUntil: "load" });
await sleep(3000);
check("a failing download link leaves /thanks in place", downloads > n0 && new URL(p3.url()).pathname === "/thanks" && (await p3.locator("#thx-title").isVisible()), `${downloads - n0} request(s), ${new URL(p3.url()).pathname}`);
check("and the key still shows", (await p3.locator(".thx-key-box").innerText()).trim() === derive(TX.ours));
await browser.close();
mock.close();
await db.end();
const failed = results.filter((x) => !x).length;
console.log(`\n${results.length - failed} passed, ${failed} failed`);
process.exit(failed ? 1 : 0);
