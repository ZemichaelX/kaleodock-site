// Checkout round: the license server flow end to end on a local production build,
// against a local Postgres, with a mock in place of the Paddle API and Loops
// (KD_TEST_PADDLE_API / KD_TEST_LOOPS_API, ignored by production builds).
// Usage: BASE=http://localhost:3220 DATABASE_URL=... SECRET=... KEY_SECRET=<base64> PUBKEY=<base64 spki> MOCK_PORT=4010 node license-flow.mjs
import http from "node:http";
import crypto from "node:crypto";
import pg from "pg";

const BASE = process.env.BASE, SECRET = process.env.SECRET, MOCK_PORT = +process.env.MOCK_PORT;
const pub = crypto.createPublicKey({ key: Buffer.from(process.env.PUBKEY, "base64"), format: "der", type: "spki" });
const db = new pg.Client({ connectionString: process.env.DATABASE_URL }); await db.connect();
const results = [];
const check = (name, ok, info = "") => { results.push(!!ok); console.log(`${ok ? "PASS" : "FAIL"}  ${name}  ${info}`); };

// ---- the mock: Paddle customers API and Loops transactional ----
const emails = []; let loopsFail = false;
const mock = http.createServer((req, res) => {
  let body = ""; req.on("data", (c) => (body += c)); req.on("end", () => {
    if (req.method === "GET" && req.url.startsWith("/customers/")) {
      res.writeHead(200, { "content-type": "application/json" }); return res.end(JSON.stringify({ data: { id: req.url.split("/")[2], email: "buyer@example.com" } }));
    }
    if (req.method === "POST" && req.url === "/api/v1/transactional") {
      if (loopsFail) { res.writeHead(500); return res.end("{}"); }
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
const completed = (id, price = LAUNCH) => ({ event_id: `evt_${id}`, event_type: "transaction.completed", data: { id, status: "completed", customer_id: "ctm_test1", items: [{ price: { id: price }, quantity: 1 }] } });
await db.query("delete from activations; delete from licenses");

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
check("license kept, email not marked sent", (await db.query("select emailed_at from licenses where paddle_transaction_id = $1", [e2.data.id])).rows[0]?.emailed_at === null);
loopsFail = false;
check("retry succeeds and sends one email", (await hook(e2)) === 200 && emails.length === 2);
const key2 = emails[1].body.dataVariables.licenseKey;
check("retry emails the key whose hash was stored first", (await db.query("select key_hash from licenses where paddle_transaction_id = $1", [e2.data.id])).rows[0].key_hash === sha(key2));
check("two purchases, two different keys", key !== key2);

// ---- someone else's price ----
check("a transaction for another price makes no key", (await hook(completed("txn_01test0000000000000003", "pri_someoneelse"))) === 200 && (await db.query("select count(*)::int n from licenses")).rows[0].n === 2);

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
const act = (await db.query("select device_hash from activations")).rows;
check("activations store only device hashes", act.length >= 4 && act.every((r) => /^[0-9a-f]{64}$/.test(r.device_hash)) && !JSON.stringify(act).includes("dev-"));
check("wrong key: 404 invalid_key", (await api("activate", { key: "KD-2345-6789-ABCD-EFGH", deviceId: devs[0] })).json.error === "invalid_key");
check("malformed key: refused", (await api("activate", { key: "hello", deviceId: devs[0] })).status >= 400);
check("missing device id: 400", (await api("activate", { key })).status === 400);

// ---- refunds and chargebacks ----
const adj = (txn, action, type, status) => ({ event_id: `evt_adj_${txn}_${action}_${type}_${status}`, event_type: "adjustment.updated", data: { id: "adj_1", action, type, status, transaction_id: txn } });
check("a partial refund leaves the key alone", (await hook(adj(e1.data.id, "refund", "partial", "approved"))) === 200 && (await api("validate", { key, deviceId: devs[1] })).json.ok === true);
check("a full refund awaiting approval leaves the key alone", (await hook(adj(e1.data.id, "refund", "full", "pending_approval"))) === 200 && (await api("validate", { key, deviceId: devs[1] })).json.ok === true);
check("an approved full refund revokes the key", (await hook(adj(e1.data.id, "refund", "full", "approved"))) === 200 && (await api("validate", { key, deviceId: devs[1] })).json.error === "revoked");
check("a revoked key can't activate (403)", (await api("activate", { key, deviceId: "dev-eeeeeeee-5" })).status === 403);
check("a chargeback revokes the other key", (await hook(adj(e2.data.id, "chargeback", "full", "approved"))) === 200 && (await api("activate", { key: key2, deviceId: devs[0] })).json.error === "revoked");

// ---- rate limit ----
let limited = 0; for (let i = 0; i < 25; i++) if ((await api("validate", { key: "KD-2345-6789-ABCD-EFGH", deviceId: `dev-rate-${i}xx` })).status === 429) limited++;
check("rate limit kicks in (25 calls in a minute from one caller)", limited >= 5, `${limited} limited`);

// ---- the checkout price ----
const price = await (await fetch(`${BASE}/api/checkout/price`)).json();
check("checkout price: sandbox launch price before a launch date", price.priceId === LAUNCH && price.price.amountText === "$6.99", JSON.stringify(price));

console.log(`${results.filter(Boolean).length}/${results.length} pass`);
mock.close(); await db.end();
