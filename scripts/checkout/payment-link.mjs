/**
 * A Paddle payment link (/?_ptxn=txn_...) opens its checkout, before launch too, and nothing else does.
 * Paddle's CDN is replaced by the test, as in paddle-retry.mjs.
 * Usage: node scripts/checkout/payment-link.mjs [base | --serve=port]   (any build, also a production one)
 * Fails without PaymentLink.tsx: the link opens the home page and Paddle.js is never asked for.
 */
import { spawn } from "node:child_process";
import { createRequire } from "node:module";
const { chromium } = createRequire(import.meta.url)("playwright");
const port = /^--serve=(\d+)$/.exec(process.argv[2] ?? "")?.[1];
const base = port ? `http://localhost:${port}` : process.argv[2] || "http://localhost:3483";
let server = null;
if (port) {
  server = spawn("npx", ["next", "start", "-p", port], { stdio: "ignore", detached: true });
  for (let i = 0; i < 120 && !(await fetch(`${base}/robots.txt`).then((r) => r.ok, () => false)); i++) await new Promise((r) => setTimeout(r, 500));
}
const TXN = "txn_01hv8wptq8987qeep44cyrewp9";
const FAKE = `window.PaddleBillingV1 = { Initialized: false, Environment: { set(e) { window.__env = e; } }, Initialize(o) { this.Initialized = true; window.__options = o; window.__inits = (window.__inits || 0) + 1; }, Update() {}, Checkout: { open(o) { (window.__opened ||= []).push(o); } } };`;
const browser = await chromium.launch(process.env.KD_CHROME ? { executablePath: process.env.KD_CHROME } : {});
let allOk = true;
const say = (ok, text) => {
  allOk &&= ok;
  console.log(`${ok ? "ok  " : "FAIL"} ${text}`);
};

async function visit(query, { answers = true, width = 1440, height = 900 } = {}) {
  const page = await browser.newPage({ viewport: { width, height } });
  const seen = { paddle: 0, page };
  await page.route("https://cdn.paddle.com/**", (route) => {
    seen.paddle++;
    if (answers) return route.fulfill({ status: 200, contentType: "application/javascript", body: FAKE });
  });
  // A script that never answers holds the load event back.
  await page.goto(`${base}/${query}`, { waitUntil: answers ? "load" : "domcontentloaded" });
  return seen;
}

for (const [width, height] of [[1440, 900], [390, 844]]) {
  const v = await visit(`?_ptxn=${TXN}`, { width, height });
  await v.page.waitForFunction(() => window.__opened?.length, null, { timeout: 15000 }).catch(() => {});
  await v.page.waitForTimeout(500);
  const got = await v.page.evaluate(() => ({ opened: window.__opened ?? [], inits: window.__inits ?? 0, env: window.__env, token: window.__options?.token?.slice(0, 5) }));
  say(got.opened.length === 1 && got.opened[0].transactionId === TXN && !got.opened[0].items && got.inits === 1, `${width}: the link opens its own transaction once (${got.env}, ${got.token})`);

  // Paid: on to /thanks with the transaction, as after a Buy.
  await v.page.evaluate((id) => window.__options.eventCallback({ name: "checkout.completed", data: { transaction_id: id, customer: { email: "a@example.com" } } }), TXN);
  await v.page.waitForURL(/\/thanks/, { timeout: 15000 }).catch(() => {});
  say(v.page.url().includes(`/thanks?txn=${TXN}`), `${width}: paid, it goes to /thanks with the transaction`);
  await v.page.close();
}

for (const query of ["", "?_ptxn=", "?_ptxn=txn_short", `?_ptxn=${TXN}%22%3E`, "?_ptxn=javascript:alert(1)"]) {
  const v = await visit(query);
  await v.page.waitForTimeout(2500);
  const opened = await v.page.evaluate(() => window.__opened?.length ?? 0);
  say(v.paddle === 0 && opened === 0, `"/${query}": Paddle isn't asked for`);
  await v.page.close();
}

{
  const v = await visit(`?_ptxn=${TXN}`, { answers: false });
  await v.page.waitForFunction(() => /payment link didn.t load/i.test(document.body.innerText), null, { timeout: 20000 }).catch(() => {});
  const box = await v.page.locator(".checkout-notice").boundingBox().catch(() => null);
  say(Boolean(box), "Paddle never answers: the page says so, and to reload");
  if (process.env.KD_SHOT) await v.page.screenshot({ path: process.env.KD_SHOT });
  await v.page.close();
}

await browser.close();
if (server) process.kill(-server.pid);
process.exit(allOk ? 0 : 1);
