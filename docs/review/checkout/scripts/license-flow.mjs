// Checkout round: the license server flow end to end on a local production build,
// against a local Postgres, with a mock in place of the Paddle API and Loops
// (KD_TEST_PADDLE_API / KD_TEST_LOOPS_API, ignored by production builds).
// Usage: BASE=http://localhost:3220 DATABASE_URL=... SECRET=... KEY_SECRET=<base64> PUBKEY=<base64 spki> MOCK_PORT=4010 node license-flow.mjs
import http from "node:http";
import crypto from "node:crypto";
import pg from "pg";
import fs from "node:fs";

const BASE = process.env.BASE, SECRET = process.env.SECRET, MOCK_PORT = +process.env.MOCK_PORT;
const pub = crypto.createPublicKey({ key: Buffer.from(process.env.PUBKEY, "base64"), format: "der", type: "spki" });
const db = new pg.Client({ connectionString: process.env.DATABASE_URL }); await db.connect();
const results = [];
const check = (name, ok, info = "") => { results.push(!!ok); console.log(`${ok ? "PASS" : "FAIL"}  ${name}  ${info}`); };

// ---- the mock: Paddle customers API and Loops transactional ----
const emails = []; let loopsFail = false; const seenIdem = new Set(); const duringSend = [];
const mock = http.createServer((req, res) => {
  let body = ""; req.on("data", (c) => (body += c)); req.on("end", () => {
    if (req.method === "GET" && req.url.startsWith("/customers/")) {
      res.writeHead(200, { "content-type": "application/json" }); return res.end(JSON.stringify({ data: { id: req.url.split("/")[2], email: "buyer@example.com" } }));
    }
    if (req.method === "POST" && req.url === "/api/v1/transactional") {
      if (loopsFail) { res.writeHead(500); return res.end("{}"); }
      // As Loops: an idempotency key it has already taken is answered 409 and sends nothing.
      if (seenIdem.has(req.headers["idempotency-key"])) { res.writeHead(409); return res.end("{}"); }
      seenIdem.add(req.headers["idempotency-key"]);
      const txn = String(req.headers["idempotency-key"]).replace(/^license-/, "");
      db.query("select emailed_at from licenses where paddle_transaction_id = $1", [txn]).then((r) => duringSend.push(r.rows[0]?.emailed_at ?? null)).catch(() => {});
      emails.push({ auth: req.headers.authorization, idem: req.headers["idempotency-key"], body: JSON.parse(body) });
      res.writeHead(200, { "content-type": "application/json" }); return res.end('{"success":true}');
    }
    res.writeHead(404); res.end();
  });
}).listen(MOCK_PORT);

const sign = (raw, ts = Math.floor(Date.now() / 1000), secret = SECRET) => `ts=${ts};h1=${crypto.createHmac("sha256", secret).update(`${ts}:${raw}`).digest("hex")}`;
const hook = async (event, sig) => { const raw = JSON.stringify(event); const r = await fetch(`${BASE}/api/paddle/webhook`, { method: "POST", headers: { "content-type": "application/json", ...(sig === null ? {} : { "paddle-signature": sig ?? sign(raw) }) }, body: raw }); return r.status; };
const api = async (path, body) => { const r = await fetch(`${BASE}/api/license/${path}`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) }); return { status: r.status, json: await r.json() }; };
const verify = (token) => { const [body, sig] = token.split("."); return crypto.verify(null, Buffer.from(body), pub, Buffer.from(sig, "base64url")) ? JSON.parse(Buffer.from(body, "base64url").toString()) : null; };
const sha = (s) => crypto.createHash("sha256").update(s).digest("hex");
// The key a transaction should get, from LICENSE_KEY_SECRET alone (an independent copy of
// src/lib/server/license.ts deriveKey): proves keys don't depend on the signing key.
const deriveKey = (txn, env = "sandbox") => {
  let n = BigInt(`0x${crypto.createHmac("sha256", Buffer.from(process.env.KEY_SECRET, "base64")).update(`${env}:${txn}`).digest().subarray(0, 16).toString("hex")}`);
  const A = "23456789ABCDEFGHJKMNPQRSTVWXYZ"; let c = "";
  for (let i = 0; i < 16; i++) { c += A[Number(n % 30n)]; n /= 30n; }
  return `KD-${c.slice(0, 4)}-${c.slice(4, 8)}-${c.slice(8, 12)}-${c.slice(12, 16)}`;
};


const LAUNCH = "pri_01m8k0xd1dm24hmqqrntvbybh4", REGULAR = "pri_01m98qfqhk1k5f5ztqfew6yxsc";
// Paddle's transaction.completed carries the paid total in details.totals.total (smallest unit).
const completed = (id, price = LAUNCH, total = price === LAUNCH ? "699" : "999") => ({ event_id: `evt_${id}`, event_type: "transaction.completed", data: { id, status: "completed", customer_id: "ctm_test1", currency_code: "USD", items: [{ price: { id: price }, quantity: 1 }], ...(total ? { details: { totals: { total } } } : {}) } });
const fixture = (name) => JSON.parse(fs.readFileSync(new URL(`../fixtures/${name}`, import.meta.url), "utf8"));
await db.query("delete from license_adjustments; delete from activations; delete from licenses");
let adjN = 0;
const adj = (event, data) => ({ event_type: event, data: { id: `adj_01flowtest${String(++adjN).padStart(17, "0")}`, type: "full", items: [{ type: "full" }], ...data } });

// ---- signatures ----
const e1 = completed("txn_01test0000000000000001");
check("unsigned webhook is refused (401)", (await hook(e1, null)) === 401);
check("webhook signed with another secret is refused", (await hook(e1, sign(JSON.stringify(e1), undefined, "pdl_ntfset_wrong"))) === 401);
check("webhook signed 10 minutes ago is refused", (await hook(e1, sign(JSON.stringify(e1), Math.floor(Date.now() / 1000) - 600))) === 401);
check("nothing stored after refused webhooks", (await db.query("select count(*)::int n from licenses")).rows[0].n === 0);

// ---- transaction.completed ----
check("transaction.completed accepted (200)", (await hook(e1)) === 200);
let lic = (await db.query("select * from licenses where paddle_transaction_id = $1", [e1.data.id])).rows;
check("one license stored", lic.length === 1);
const key = emails[0]?.body?.dataVariables?.licenseKey;
check("one email sent through Loops", emails.length === 1, JSON.stringify(emails[0]?.body?.email));
check("key looks like KD-XXXX-XXXX-XXXX-XXXX with no ambiguous characters", /^KD(-[23456789ABCDEFGHJKMNPQRSTVWXYZ]{4}){4}$/.test(key || ""), key);
check("the key comes from LICENSE_KEY_SECRET and the transaction ID only (not the signing key)", key === deriveKey(e1.data.id));
check("only the key's hash is stored", lic[0].key_hash === sha(key) && !JSON.stringify(lic[0]).includes(key));
check("stored: transaction, customer, email, price, created", lic[0].paddle_customer_id === "ctm_test1" && lic[0].email === "buyer@example.com" && lic[0].price_id === LAUNCH && !!lic[0].created_at && lic[0].env === "sandbox");
check("email carries the download link and an idempotency key", !!emails[0].body.dataVariables.downloadUrl && emails[0].idem === `license-${e1.data.id}`);
check("same event again: 200, still one license, no second email", (await hook(e1)) === 200 && (await db.query("select count(*)::int n from licenses")).rows[0].n === 1 && emails.length === 1);
const e1b = { ...e1, event_id: "evt_other_delivery" };
check("same transaction under a new event id: still one key", (await hook(e1b)) === 200 && (await db.query("select count(*)::int n from licenses")).rows[0].n === 1 && emails.length === 1);

// ---- email failure, then Paddle's retry ----
const e2 = completed("txn_01test0000000000000002", REGULAR);
loopsFail = true;
check("email failure returns 500 so Paddle retries", (await hook(e2)) === 500);
check("license kept, email not marked sent, and (KD-139) the send's claim let go", await (async () => { const r = (await db.query("select emailed_at, email_claimed_at from licenses where paddle_transaction_id = $1", [e2.data.id])).rows[0]; return r && r.emailed_at === null && r.email_claimed_at === null; })());
loopsFail = false;
check("retry succeeds and sends one email", (await hook(e2)) === 200 && emails.length === 2);
const key2 = emails[1].body.dataVariables.licenseKey;
check("retry emails the key whose hash was stored first", (await db.query("select key_hash from licenses where paddle_transaction_id = $1", [e2.data.id])).rows[0].key_hash === sha(key2));
check("two purchases, two different keys", key !== key2);

// ---- KD-139: emailed_at only once Loops has taken it; a stale claim can be taken again ----
const kd = async (txn) => (await db.query("select emailed_at, email_claimed_at from licenses where paddle_transaction_id = $1", [txn])).rows[0];
// The process ended mid-send: a claim, no emailed_at. A fresh claim blocks (500, Paddle retries) ...
const e5 = completed("txn_01test0000000000000005", LAUNCH);
loopsFail = true; await hook(e5); loopsFail = false;
await db.query("update licenses set email_claimed_at = now() where paddle_transaction_id = $1", [e5.data.id]);
const before5 = emails.length;
check("KD-139: a claim under 5 minutes old: 500 and no email (another delivery may be sending)", (await hook(e5)) === 500 && emails.length === before5 && (await kd(e5.data.id)).emailed_at === null);
// ... one older than 5 minutes is taken again.
await db.query("update licenses set email_claimed_at = now() - interval '6 minutes' where paddle_transaction_id = $1", [e5.data.id]);
const r5 = await hook(e5);
check("KD-139: a claim over 5 minutes old is taken again: 200, one email, emailed_at set, claim cleared", r5 === 200 && emails.length === before5 + 1 && (await kd(e5.data.id)).emailed_at !== null && (await kd(e5.data.id)).email_claimed_at === null);
check("KD-139: emailed_at was still empty while Loops was being asked", duringSend.length > 0 && duringSend.every((x) => x === null), JSON.stringify(duringSend.slice(-3)));
check("KD-139: the repeat used the purchase's own idempotency key", emails.at(-1).idem === `license-${e5.data.id}`);
// Loops took it, then the database lost the write: the retry after the claim runs out gets 409 and marks it sent, no second email.
await db.query("update licenses set emailed_at = null, email_claimed_at = now() - interval '6 minutes' where paddle_transaction_id = $1", [e5.data.id]);
const before5b = emails.length;
check("KD-139: Loops had it but emailed_at was lost: 200, Loops answers 409, no second email, emailed_at set", (await hook(e5)) === 200 && emails.length === before5b && (await kd(e5.data.id)).emailed_at !== null);

// ---- someone else's price ----
check("a transaction for another price makes no key", (await hook(completed("txn_01test0000000000000003", "pri_someoneelse"))) === 200 && (await db.query("select count(*)::int n from licenses where paddle_transaction_id = 'txn_01test0000000000000003'")).rows[0].n === 0);

// ---- activation ----
const devs = ["dev-aaaaaaaa-1", "dev-bbbbbbbb-2", "dev-cccccccc-3", "dev-dddddddd-4"];
for (let i = 0; i < 3; i++) {
  const r = await api("activate", { key, deviceId: devs[i] });
  const p = r.json.token && verify(r.json.token);
  check(`activate device ${i + 1}: ok, token signed (Ed25519)`, r.status === 200 && r.json.ok && p && p.env === "sandbox" && p.max === 3 && r.json.devices.used === i + 1, JSON.stringify(r.json.devices));
}
check("same device again is fine (no extra slot)", ((await api("activate", { key: key.toLowerCase().replace(/-/g, " "), deviceId: devs[0] })).json.devices?.used) === 3);
const fourth = await api("activate", { key, deviceId: devs[3] });
check("a 4th device is refused (409 device_limit)", fourth.status === 409 && fourth.json.error === "device_limit", JSON.stringify(fourth.json));
check("validate an active device: ok with a fresh token", (await api("validate", { key, deviceId: devs[1] })).json.ok === true);
check("validate a device that isn't active: not_activated", (await api("validate", { key, deviceId: devs[3] })).json.error === "not_activated");
const de = await api("deactivate", { key, deviceId: devs[2] });
check("deactivate frees a slot", de.status === 200 && de.json.released && de.json.devices.used === 2, JSON.stringify(de.json));
check("then the 4th device activates", (await api("activate", { key, deviceId: devs[3] })).status === 200);
// Support releases devs[0] by hand (scripts/support/license.mjs writes released_by "support"): validate says so.
await db.query("update activations set released_at = now(), released_by = 'support' where device_hash = $1 and released_at is null", [sha(`device:${devs[0]}`)]);
const supV = await api("validate", { key, deviceId: devs[0] });
check("a PC support released: 404 not_activated, reason support", supV.status === 404 && supV.json.error === "not_activated" && supV.json.reason === "support", JSON.stringify(supV.json));
check("its key typed in again: activate works and ends the mark", (await api("activate", { key, deviceId: devs[0] })).status === 200 && (await api("validate", { key, deviceId: devs[0] })).json.ok === true);
const act = (await db.query("select device_hash from activations")).rows;
check("activations store only device hashes", act.length >= 4 && act.every((r) => /^[0-9a-f]{64}$/.test(r.device_hash)) && !JSON.stringify(act).includes("dev-"));
check("wrong key: 404 invalid_key", (await api("activate", { key: "KD-2345-6789-ABCD-EFGH", deviceId: devs[0] })).json.error === "invalid_key");
check("malformed key: refused", (await api("activate", { key: "hello", deviceId: devs[0] })).status >= 400);
check("missing device id: 400", (await api("activate", { key })).status === 400);

// ---- refunds and chargebacks (review fix: never by the top-level type alone) ----
const valid = async (k, d = devs[1]) => (await api("validate", { key: k, deviceId: d })).json;
const partial = fixture("adjustment-partial-refund.json"); partial.data.transaction_id = e1.data.id;
check("a genuinely partial refund ($3.00 of $6.99, item partial): 200, key still works", (await hook(partial)) === 200 && (await valid(key)).ok === true);
// One refund, as Paddle sends it: created pending, then updated (same ID) when approved.
const pending = { event_type: "adjustment.created", data: { id: "adj_01flowpending00000000000001", updated_at: "2026-12-24T01:00:00Z", action: "refund", type: "full", status: "pending_approval", transaction_id: e1.data.id, items: [{ type: "full" }], totals: { total: "699", currency_code: "USD" } } };
check("a full refund still pending approval: key still works", (await hook(pending)) === 200 && (await valid(key)).ok === true);
const byTotal = { event_type: "adjustment.updated", data: { id: "adj_01flowpending00000000000001", updated_at: "2026-12-24T01:10:00Z", action: "refund", type: "partial", status: "approved", transaction_id: e1.data.id, items: [{ type: "partial" }], totals: { total: "699", currency_code: "USD" } } };
check("refunded total equals the paid total ($6.99): revoked, even with type partial everywhere", (await hook(byTotal)) === 200 && (await valid(key)).error === "revoked");
const refAct = await api("activate", { key, deviceId: "dev-eeeeeeee-5" });
check("a revoked key can't activate (403), and a refunded one says reason refund", refAct.status === 403 && JSON.stringify(refAct.json) === JSON.stringify({ ok: false, error: "revoked", reason: "refund" }), JSON.stringify(refAct.json));

// The owner's exact payload from the sandbox: top-level "partial", its one item "full".
const dash = fixture("adjustment-full-refund-from-dashboard.json");
check("the dashboard purchase (txn_01m99134...) gets a key", (await hook(completed(dash.data.transaction_id))) === 200);
const dashKey = deriveKey(dash.data.transaction_id);
check("that key activates", (await api("activate", { key: dashKey, deviceId: "dev-dash-00001" })).status === 200);
check("the owner's exact full-refund payload revokes it", (await hook(dash)) === 200 && (await valid(dashKey, "dev-dash-00001")).error === "revoked");
check("delivered again: still 200, still revoked", (await hook(dash)) === 200 && (await valid(dashKey, "dev-dash-00001")).error === "revoked");

// A license from before the paid total was stored (like the preview's first test purchase).
const legacy = completed("txn_01legacy000000000000001", LAUNCH, null);
check("a purchase without a stored total gets a key", (await hook(legacy)) === 200 && (await db.query("select paid_total from licenses where paddle_transaction_id = $1", [legacy.data.id])).rows[0].paid_total === null);
const legacyRefund = structuredClone(dash); legacyRefund.data.transaction_id = legacy.data.id; legacyRefund.data.id = "adj_01flowlegacy000000000000001";
check("its full refund (items all full) still revokes", (await hook(legacyRefund)) === 200 && (await valid(deriveKey(legacy.data.id))).error === "revoked");

const cb2 = adj("adjustment.created", { action: "chargeback", status: "approved", updated_at: "2026-12-24T02:00:00Z", transaction_id: e2.data.id, totals: { total: "999", currency_code: "USD" } });
const cbAct = await (async () => { await hook(cb2); return api("activate", { key: key2, deviceId: devs[0] }); })();
check("a chargeback revokes the other key: 403 revoked, and no reason (a won dispute can turn it on again)", cbAct.status === 403 && JSON.stringify(cbAct.json) === JSON.stringify({ ok: false, error: "revoked" }), JSON.stringify(cbAct.json));

// ---- KD-138: a chargeback Paddle wins back gives the key back; a refund never comes back ----
// Paddle's words (paddle-openapi): a chargeback_reverse is "automatically created by Paddle when Paddle
// contests a chargeback successfully", and the chargeback's status becomes "reversed".
const stateOf = async (txn) => (await db.query("select revoked_at, revoked_reason from licenses where paddle_transaction_id = $1", [txn])).rows[0];
check("KD-138: the chargeback is kept as the reason", (await stateOf(e2.data.id)).revoked_reason === "chargeback");
const rev2 = adj("adjustment.created", { action: "chargeback_reverse", status: "approved", updated_at: "2026-12-24T03:00:00Z", transaction_id: e2.data.id });
check("KD-138: chargeback_reverse: 200 and the key activates again", (await hook(rev2)) === 200 && (await api("activate", { key: key2, deviceId: devs[0] })).status === 200);
const cb2rev = structuredClone(cb2); cb2rev.event_type = "adjustment.updated"; cb2rev.data.status = "reversed"; cb2rev.data.updated_at = "2026-12-24T03:00:01Z";
check("KD-138: the chargeback then marked reversed: key still works", (await hook(cb2rev)) === 200 && (await stateOf(e2.data.id)).revoked_at === null);
check("KD-138: the old chargeback delivered again late (older updated_at): key still works", (await hook(cb2)) === 200 && (await stateOf(e2.data.id)).revoked_at === null);
const warn = adj("adjustment.created", { action: "chargeback_warning", status: "approved", transaction_id: e2.data.id });
check("KD-138: a chargeback warning changes nothing", (await hook(warn)) === 200 && (await stateOf(e2.data.id)).revoked_at === null);

// Every order of the three events gives the same end: the key works.
const perms = [[0, 1, 2], [0, 2, 1], [1, 0, 2], [1, 2, 0], [2, 0, 1], [2, 1, 0]];
let sameEnd = 0;
for (const [i, order] of perms.entries()) {
  const t = completed(`txn_01order00000000000000${i}${i}`, LAUNCH);
  await hook(t);
  const cb = adj("adjustment.created", { action: "chargeback", status: "approved", updated_at: "2026-12-24T02:00:00Z", transaction_id: t.data.id });
  const cbUpd = { event_type: "adjustment.updated", data: { ...cb.data, status: "reversed", updated_at: "2026-12-24T03:00:01Z" } };
  const rv = adj("adjustment.created", { action: "chargeback_reverse", status: "approved", updated_at: "2026-12-24T03:00:00Z", transaction_id: t.data.id });
  const events = [cb, cbUpd, rv];
  const codes = []; for (const k of order) codes.push(await hook(events[k]));
  const st = await stateOf(t.data.id);
  if (codes.every((c) => c === 200) && st.revoked_at === null) sameEnd++;
}
check("KD-138: chargeback, its reversal and its update in all 6 orders: the key works every time", sameEnd === 6, `${sameEnd}/6`);
// Only the chargeback without its reversal: revoked in either order of its two copies.
const tOnly = completed("txn_01order000000000000000cb", LAUNCH); await hook(tOnly);
const cbOnly = adj("adjustment.created", { action: "chargeback", status: "approved", updated_at: "2026-12-24T02:00:00Z", transaction_id: tOnly.data.id });
await hook(adj("adjustment.created", { action: "chargeback_warning", status: "approved", transaction_id: tOnly.data.id })); await hook(cbOnly);
check("KD-138: a chargeback not won back stays revoked", (await stateOf(tOnly.data.id)).revoked_reason === "chargeback");

// A refund is final: a later chargeback and its reversal don't bring the key back.
const tRef = completed("txn_01refundfinal000000000001", LAUNCH); await hook(tRef);
await hook(adj("adjustment.created", { action: "refund", status: "approved", updated_at: "2026-12-24T01:00:00Z", transaction_id: tRef.data.id }));
const cbR = adj("adjustment.created", { action: "chargeback", status: "approved", updated_at: "2026-12-24T02:00:00Z", transaction_id: tRef.data.id });
await hook(cbR);
await hook(adj("adjustment.created", { action: "chargeback_reverse", status: "approved", updated_at: "2026-12-24T03:00:00Z", transaction_id: tRef.data.id }));
await hook({ event_type: "adjustment.updated", data: { ...cbR.data, status: "reversed", updated_at: "2026-12-24T03:00:01Z" } });
const sRef = await stateOf(tRef.data.id);
check("KD-138: refunded, then a chargeback won back: still revoked, reason refund", sRef.revoked_at !== null && sRef.revoked_reason === "refund");
check("KD-138: a chargeback_reverse for a purchase with no license: 500, so Paddle retries", (await hook(adj("adjustment.created", { action: "chargeback_reverse", status: "approved", transaction_id: "txn_01nolicense000000000002" }))) === 500);
const unknown = structuredClone(dash); unknown.data.transaction_id = "txn_01nolicense000000000001";
check("a full refund with no license to revoke: 500, so Paddle retries", (await hook(unknown)) === 500);
check("the paid total is stored with the license", (await db.query("select paid_total, currency_code from licenses where paddle_transaction_id = $1", [e1.data.id])).rows[0].paid_total === "699");

// ---- rate limit ----
let limited = 0; for (let i = 0; i < 25; i++) if ((await api("validate", { key: "KD-2345-6789-ABCD-EFGH", deviceId: `dev-rate-${i}xx` })).status === 429) limited++;
check("rate limit kicks in (25 calls in a minute from one caller)", limited >= 5, `${limited} limited`);

// ---- the checkout price ----
const price = await (await fetch(`${BASE}/api/checkout/price`)).json();
check("checkout price: sandbox launch price before a launch date", price.priceId === LAUNCH && price.price.amountText === "$6.99", JSON.stringify(price));

console.log(`${results.filter(Boolean).length}/${results.length} pass`);
mock.close(); await db.end();
