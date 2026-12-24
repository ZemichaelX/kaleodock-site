// Checkout round: (1) eight devices activating one key at the same moment: exactly 3 win;
// (2) priceState at the boundaries of the launch window.
import crypto from "node:crypto";
import pg from "pg";
import http from "node:http";
const emails = [];
const mock = http.createServer((req, res) => { let b = ""; req.on("data", (c) => (b += c)); req.on("end", () => {
  if (req.url.startsWith("/customers/")) { res.writeHead(200); return res.end('{"data":{"email":"race@example.com"}}'); }
  emails.push(b); res.writeHead(200); res.end('{"success":true}'); }); }).listen(+process.env.MOCK_PORT);
const BASE = process.env.BASE, SECRET = process.env.SECRET;
const results = []; const check = (n, ok, i = "") => { results.push(!!ok); console.log(`${ok ? "PASS" : "FAIL"}  ${n}  ${i}`); };
const db = new pg.Client({ connectionString: process.env.DATABASE_URL }); await db.connect();
const raw = JSON.stringify({ event_type: "transaction.completed", data: { id: "txn_01race000000000000000001", customer_id: "ctm_race", items: [{ price: { id: "pri_01m8k0xd1dm24hmqqrntvbybh4" } }] } });
const ts = Math.floor(Date.now() / 1000);
const sig = `ts=${ts};h1=${crypto.createHmac("sha256", SECRET).update(`${ts}:${raw}`).digest("hex")}`;
// Two deliveries of the same event at once: one license.
const [a, b] = await Promise.all([1, 2].map(() => fetch(`${BASE}/api/paddle/webhook`, { method: "POST", headers: { "paddle-signature": sig }, body: raw }).then((r) => r.status)));
// KD-139: the one that finds the other sending answers 500 (Paddle retries it); the retry is a 200, and still one email.
check("two simultaneous deliveries of one event: one license, one email; a 500 only while the other sends", [a, b].includes(200) && [a, b].every((c) => c === 200 || c === 500) && (await db.query("select count(*)::int n from licenses where paddle_transaction_id = 'txn_01race000000000000000001'")).rows[0].n === 1 && emails.length === 1, `${a},${b} emails ${emails.length}`);
const retry = await fetch(`${BASE}/api/paddle/webhook`, { method: "POST", headers: { "paddle-signature": sig }, body: raw }).then((r) => r.status);
check("Paddle's retry of it: 200, still one email", retry === 200 && emails.length === 1, `${retry} emails ${emails.length}`);

// The key a transaction should get, from LICENSE_KEY_SECRET alone (an independent copy of
// src/lib/server/license.ts deriveKey): proves keys don't depend on the signing key.
const deriveKey = (txn, env = "sandbox") => {
  let n = BigInt(`0x${crypto.createHmac("sha256", Buffer.from(process.env.KEY_SECRET, "base64")).update(`${env}:${txn}`).digest().subarray(0, 16).toString("hex")}`);
  const A = "23456789ABCDEFGHJKMNPQRSTVWXYZ"; let c = "";
  for (let i = 0; i < 16; i++) { c += A[Number(n % 30n)]; n /= 30n; }
  return `KD-${c.slice(0, 4)}-${c.slice(4, 8)}-${c.slice(8, 12)}-${c.slice(12, 16)}`;
};
const key = deriveKey("txn_01race000000000000000001");
const outs = await Promise.all(Array.from({ length: 8 }, (_, i) => fetch(`${BASE}/api/license/activate`, { method: "POST", headers: { "content-type": "application/json", "x-real-ip": `10.0.0.${i}` }, body: JSON.stringify({ key, deviceId: `race-device-${i}` }) }).then((r) => r.status)));
check("8 devices at once: exactly 3 activate, 5 refused", outs.filter((s) => s === 200).length === 3 && outs.filter((s) => s === 409).length === 5, outs.join(","));
await db.end();

const { priceState } = await import(process.env.PRICING);
const at = (iso) => priceState(new Date(iso), "2027-01-04");
check("no launch date: pre-launch line", priceState(new Date(), null).line === "$6.99 for the first 14 days after launch, then $9.99");
check("the day before launch: pre-launch, $6.99", at("2027-01-03T23:59:59Z").phase === "prelaunch");
check("launch day: launch price, until 17 January 2027", at("2027-01-04T00:00:00Z").line === "Launch price until 17 January 2027, then $9.99", at("2027-01-04T00:00:00Z").line);
check("day 14, last second: still launch price", at("2027-01-17T23:59:59Z").kind === "launch");
check("day 15: regular price $9.99", at("2027-01-18T00:00:00Z").kind === "regular" && at("2027-01-18T00:00:00Z").amountText === "$9.99");
console.log(`${results.filter(Boolean).length}/${results.length} pass`);
mock.close();
