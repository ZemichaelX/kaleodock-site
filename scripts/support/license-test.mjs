#!/usr/bin/env node
/**
 * Test for scripts/support/license.mjs, on a database on this PC only (never Neon), with stand-ins
 * for Paddle and Loops. It buys a key through the webhook's own onTransactionCompleted, fills its 3
 * PCs with activate(), then runs the support script as the owner would: find, release (no, then
 * yes), resend, refund (a partial refund that must change nothing, then a full one).
 *   DATABASE_URL=postgres://user:pass@localhost/kd_test node scripts/support/license-test.mjs
 * It empties the licenses, activations and support_log tables of that local database first.
 */
import { spawn } from "node:child_process";
import { createHash, randomBytes } from "node:crypto";
import http from "node:http";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { createJiti } from "jiti";
import pg from "pg";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const url = process.env.DATABASE_URL;
if (!url || !["localhost", "127.0.0.1", "::1"].includes(new URL(url).hostname)) {
  console.error("DATABASE_URL must be a database on this PC. This test empties its license tables.");
  process.exit(1);
}

// Stand-ins for Paddle and Loops.
let adjustments = [];
let refuseAdjustments = false;
// KD-199: what Paddle "sold" (its transactions list), filled in below; the sandbox launch price (lib/paddle.ts).
const OUR_PRICE = "pri_01m8k0xd1dm24hmqqrntvbybh4";
let sales = [];
const mails = [];
const server = http.createServer((req, res) => {
  let body = "";
  req.on("data", (c) => (body += c));
  req.on("end", () => {
    res.setHeader("content-type", "application/json");
    if (req.url.startsWith("/transactions?")) return res.end(JSON.stringify({ data: sales, meta: { pagination: { has_more: false } } }));
    if (req.url.startsWith("/customers/")) return res.end(JSON.stringify({ data: { email: "Buyer@Example.com" } }));
    if (req.url.startsWith("/adjustments")) {
      // KD-188: a key without Adjustments: Read, as Paddle answers it.
      if (refuseAdjustments) return (res.statusCode = 403), res.end(JSON.stringify({ error: { type: "request_error", code: "forbidden" } }));
      return res.end(JSON.stringify({ data: adjustments }));
    }
    if (req.url === "/api/v1/transactional") {
      mails.push({ idem: req.headers["idempotency-key"], body: JSON.parse(body) });
      return res.end(JSON.stringify({ success: true }));
    }
    res.statusCode = 404;
    res.end("{}");
  });
});
await new Promise((r) => server.listen(0, "127.0.0.1", r));
const mock = `http://127.0.0.1:${server.address().port}`;

const seed = createHash("sha256").update("kaleodock-site license test vector v1").digest();
Object.assign(process.env, {
  LICENSE_KEY_SECRET: randomBytes(32).toString("base64"),
  LICENSE_SIGNING_KEY: Buffer.concat([Buffer.from("302e020100300506032b657004220420", "hex"), seed]).toString("base64"),
  LOOPS_API_KEY: "test", LOOPS_LICENSE_EMAIL_ID: "test", PADDLE_API_KEY: "test",
  KD_TEST_PADDLE_API: mock, KD_TEST_LOOPS_API: mock,
});
delete process.env.NEXT_PUBLIC_KD_DEPLOY_ENV;

const jiti = createJiti(import.meta.url, { alias: { "server-only": path.join(root, "scripts/license/server-only-stub.cjs"), "@": path.join(root, "src") }, interopDefault: true });
const store = await jiti.import(path.join(root, "src/lib/server/licenseStore.ts"));
const lic = await jiti.import(path.join(root, "src/lib/server/license.ts"));
const { db } = await jiti.import(path.join(root, "src/lib/server/db.ts"));

const fails = [];
const check = (ok, what) => (ok ? console.log(`  ok    ${what}`) : (fails.push(what), console.log(`  FAIL  ${what}`)));
// Not spawnSync: the stand-ins above run in this process and must answer the script meanwhile.
const cli = (args, input = "", env = {}) =>
  new Promise((resolve) => {
    const p = spawn(process.execPath, [path.join(root, "scripts/support/license.mjs"), "--sandbox", ...args], { env: { ...process.env, ...env } });
    let out = "";
    p.stdout.on("data", (d) => (out += d));
    p.stderr.on("data", (d) => (out += d));
    p.on("close", () => resolve(out));
    p.stdin.end(input);
  });

const c = new pg.Client({ connectionString: url });
await c.connect();
await c.query("truncate support_log, license_adjustments, activations, licenses cascade");

const txn = "txn_" + randomBytes(13).toString("hex");
const key = lic.deriveKey(txn);
await store.onTransactionCompleted({ transactionId: txn, customerId: "ctm_test", priceId: "pri_test", paidTotal: 699, currency: "USD" });
check(mails.length === 1 && mails[0].body.dataVariables.licenseKey === key, "the purchase sends the key email once");
const dev = (n) => lic.deviceHash(`test-device-${n}`);
for (const n of [1, 2, 3]) await store.activate(key, dev(n));
check((await store.activate(key, dev(4))).error === "device_limit", "a fourth PC is refused");

let out = await cli(["find", "buyer@example.com"]);
check(out.includes(txn) && out.includes("PCs: 3 of 3 in use") && out.includes(`key ends in ${key.slice(-4)}`), "find by email (any case): the purchase, its key's end, 3 of 3 PCs");
check(!out.includes(key) && !out.includes(url) && !out.includes(process.env.LICENSE_KEY_SECRET), "find prints neither the whole key, nor the database address, nor a secret");
check(/PC 1 .*last seen \d{4}-/.test(out), "each PC shows when it was last seen");
check((await cli(["find", txn])).includes("PCs: 3 of 3 in use"), "find by transaction ID");
// KD-193: the buyer lost the address they paid with, and has the key or only its end.
check((await cli(["find", key.slice(-4).toLowerCase()])).includes(txn), "KD-193: find by the key's last 4 characters (any case)");
check((await cli(["find", key.replace(/-/g, " ")])).includes(txn), "KD-193: find by the whole key, as pasted");

out = await cli(["release", txn, "2", "--reason", "PC stolen"], "no\n");
check(out.includes("Nothing was changed.") && (await store.activate(key, dev(4))).error === "device_limit", "release answered no: nothing changes");
out = await cli(["release", txn, "2", "--reason", "PC stolen"], "yes\n");
check(out.includes("2 of 3 PCs in use now"), "release answered yes: PC 2 is freed");
check((await store.activate(key, dev(4))).ok === true, "the fourth PC activates after the release");
const v2 = await store.validate(key, dev(2));
check(v2.error === "not_activated" && v2.reason === "support", "the PC support released is told not_activated, reason support");
// The app's own release leaves no mark.
await store.deactivate(key, dev(3));
const v3 = await store.validate(key, dev(3));
check(v3.error === "not_activated" && v3.reason === undefined, "a PC the app released itself: not_activated, no reason");
// Typing the key in again (activate) works as always and ends the mark.
check((await store.activate(key, dev(2))).ok === true && (await store.validate(key, dev(2))).ok === true, "the support-released PC activates with its key typed in, and validates again");
await store.deactivate(key, dev(2));
check((await store.validate(key, dev(2))).reason === undefined, "after that, a release by the app says nothing more");
await store.activate(key, dev(3));

out = await cli(["resend", "buyer@example.com", "--reason", "key not arrived"], "yes\n");
check(mails.length === 2 && mails[1].body.dataVariables.licenseKey === key && mails[1].idem !== mails[0].idem, "resend sends the same key again, with its own idempotency key");
check(mails[1].body.email === "Buyer@Example.com", "resend goes to the purchase's address");
// KD-198: a support file with another LICENSE_KEY_SECRET stops before asking, and mails nothing.
{
  const wrong = { LICENSE_KEY_SECRET: randomBytes(32).toString("base64") };
  const o = await cli(["resend", txn, "--reason", "x"], "yes\n", wrong);
  check(o.includes("isn't the one stored for this purchase") && !o.includes("Type yes") && mails.length === 2, "KD-198: resend with another secret stops, asks nothing and mails nothing");
  const f = await cli(["find", txn], "", wrong);
  check(f.includes("WARNING") && !f.includes(`key ends in`), "KD-198: find with another secret warns and shows no (wrong) key end");
  check((await cli(["find", key.replace(/-/g, "")], "", wrong)).includes(txn), "KD-198: the whole key is still found by its stored hash");
  const f4 = await cli(["find", key.slice(-4)], "", wrong);
  check(f4.includes("No license") && f4.includes("WARNING") && f4.includes("LICENSE_KEY_SECRET"), "round 2E: find by the last 4 with another secret warns that the secret isn't the shop's");
}
// KD-193: lost the old address; checked in Paddle; the key goes to the new one, which the purchase keeps.
out = await cli(["resend", key.slice(-4), "--to", "new@example.org", "--reason", "lost old address, checked in Paddle"], "yes\n");
check(mails.length === 3 && mails[2].body.email === "new@example.org" && mails[2].body.dataVariables.licenseKey === key && out.includes("NEW address"), "KD-193: resend --to sends the key to the new address, after saying so");
check((await cli(["find", "new@example.org"])).includes(txn), "KD-193: the purchase has the new address from then on");
check((await cli(["resend", txn, "--to", "not an address", "--reason", "x"], "yes\n")).includes("isn't an email address") && mails.length === 3, "KD-193: resend --to with no address sends nothing");
out = await cli(["resend", txn, "--reason", "buyer mistyped the address at checkout"], "yes\n");
check(out.includes("--to") && !out.includes("Type yes") && mails.length === 3, "round 2E: resend whose reason is a wrong address, without --to, stops and sends nothing");

// KD-188: a key without Adjustments: Read stops with the permission's name, not "API 403".
refuseAdjustments = true;
out = await cli(["refund", txn, "--reason", "asked for a refund"], "yes\n");
check(out.includes("needs Adjustments: Read") && !out.includes("API 403"), "KD-188: a 403 from Paddle names the missing permission");
refuseAdjustments = false;
// KD-193: a refund made in Paddle and waiting for its approval is said as such.
adjustments = [{ id: "adj_01supporttest000000000000000", action: "refund", status: "pending_approval", type: "full", transaction_id: txn, items: [{ type: "full" }], totals: { total: "699", currency_code: "USD" } }];
out = await cli(["refund", txn, "--reason", "asked for a refund"], "yes\n");
check(out.includes("waiting for Paddle's approval") && !out.includes("Refund it in Paddle first") && (await store.validate(key, dev(1))).ok === true, "KD-193: a refund waiting for approval: made, waiting, the key still works");
// KD-272: a partial refund waiting for approval never ends the key, and the tool says so.
adjustments = [{ id: "adj_01supporttest00000000000000p", action: "refund", status: "pending_approval", type: "partial", transaction_id: txn, items: [{ type: "partial" }], totals: { total: "300", currency_code: "USD" } }];
out = await cli(["refund", txn, "--reason", "partial refund asked"], "yes\n");
check(out.includes("partial refund") && out.includes("keeps working") && !out.includes("stops working") && (await store.validate(key, dev(1))).ok === true, "KD-272: a waiting partial refund: the tool says the key keeps working");
adjustments = [{ id: "adj_01supporttest000000000000001", action: "refund", status: "approved", type: "partial", transaction_id: txn, items: [{ type: "partial" }], totals: { total: "300", currency_code: "USD" } }];
out = await cli(["refund", txn, "--reason", "asked for a refund"], "yes\n");
check(out.includes("Not changed.") && (await store.validate(key, dev(1))).ok === true, "a partial refund leaves the license as it is");
adjustments.push({ id: "adj_01supporttest000000000000002", action: "refund", status: "approved", type: "partial", transaction_id: txn, items: [{ type: "full" }], totals: { total: "699", currency_code: "USD" } });
out = await cli(["refund", txn, "--reason", "refunded in Paddle"], "yes\n");
check(out.includes("marked refunded") && (await store.validate(key, dev(1))).error === "revoked", "a full refund in Paddle marks it refunded, and the app is told");
check((await cli(["resend", txn, "--reason", "x"], "yes\n")).includes("refunded; no key to send"), "a refunded license sends no key");

// KD-138: a chargeback Paddle won back gives the key back through the same command.
const txn2 = "txn_" + randomBytes(13).toString("hex");
const key2 = lic.deriveKey(txn2);
await store.onTransactionCompleted({ transactionId: txn2, customerId: "ctm_test", priceId: "pri_test", paidTotal: 699, currency: "USD" });
await store.activate(key2, dev(9));
adjustments = [{ id: "adj_01supporttest000000000000003", action: "chargeback", status: "approved", type: "full", transaction_id: txn2, items: [{ type: "full" }], updated_at: "2026-12-24T02:00:00Z" }];
out = await cli(["refund", txn2, "--reason", "chargeback"], "yes\n");
check(out.includes("marked refunded") && (await store.validate(key2, dev(9))).error === "revoked", "KD-138: a chargeback marks it refunded");
check((await cli(["find", txn2])).includes("CHARGEBACK"), "KD-138: find says it was a chargeback");
adjustments = [
  { ...adjustments[0], status: "reversed", updated_at: "2026-12-24T03:00:01Z" },
  { id: "adj_01supporttest000000000000004", action: "chargeback_reverse", status: "approved", type: "full", transaction_id: txn2, items: [{ type: "full" }], updated_at: "2026-12-24T03:00:00Z" },
];
out = await cli(["refund", txn2, "--reason", "dispute won"], "yes\n");
check(out.includes("works again") && (await store.validate(key2, dev(9))).ok === true, "KD-138: Paddle won it back: the key works again");
out = await cli(["refund", txn, "--reason", "check"], "yes\n");
check(out.includes("already refunded") && (await store.validate(key, dev(1))).error === "revoked", "KD-138: the refunded one stays refunded");

// KD-139: a purchase older than 10 minutes without a confirmed email is listed by unsent.
sales = [{ id: txn, created_at: new Date().toISOString(), customer_id: "ctm_test", items: [{ price: { id: OUR_PRICE } }] }];
out = await cli(["unsent"]);
check(out.includes("Every purchase older than 10 minutes"), "KD-139: unsent with every email confirmed says so");
// KD-199: a sale Paddle has that never became a license (its notice refused) is listed; other products aren't.
check(out.includes("Every sale Paddle has from the last 3 days has a license here"), "KD-199: with every sale licensed, unsent says so");
const lostTxn = "txn_" + randomBytes(13).toString("hex");
sales.push({ id: lostTxn, created_at: new Date(Date.now() - 20 * 60_000).toISOString(), customer_id: "ctm_lost", items: [{ price: { id: OUR_PRICE } }] });
// Round 2E: a sale of a second ago may still be on its way: not listed.
const freshTxn = "txn_" + randomBytes(13).toString("hex");
sales.push({ id: freshTxn, created_at: new Date(Date.now() - 1000).toISOString(), customer_id: "ctm_fresh", items: [{ price: { id: OUR_PRICE } }] });
sales.push({ id: "txn_" + randomBytes(13).toString("hex"), created_at: new Date().toISOString(), customer_id: "ctm_other", items: [{ price: { id: "pri_someone_else" } }] });
out = await cli(["unsent"]);
check(out.includes(lostTxn) && out.includes("NO license here") && out.split("\n").filter((l) => l.includes("txn_")).length === 1, "KD-199: unsent lists Paddle's sale without a license, and not another product's");
check(!out.includes(freshTxn), "round 2E: a sale of a second ago isn't listed as lost");
sales = [];
// KD-204: a purchase whose address was never read from Paddle: resend says so and names --to.
const txn5 = "txn_" + randomBytes(13).toString("hex");
await store.onTransactionCompleted({ transactionId: txn5, customerId: "ctm_test", priceId: "pri_test", paidTotal: 699, currency: "USD" });
await c.query("update licenses set email = null, emailed_at = null where paddle_transaction_id = $1", [txn5]);
const before5 = mails.length;
out = await cli(["resend", txn5, "--reason", "x"], "yes\n");
check(out.includes("no address is stored") && out.includes("--to") && !out.includes("to null") && mails.length === before5, "KD-204: resend without a stored address says so and names --to, sends nothing");
out = await cli(["resend", txn5, "--to", "found@example.org", "--reason", "address from Paddle"], "yes\n");
check(mails.length === before5 + 1 && mails.at(-1).body.email === "found@example.org", "KD-204: resend --to then sends it");
await c.query("update licenses set emailed_at = now() where paddle_transaction_id = $1", [txn5]);
const txn3 = "txn_" + randomBytes(13).toString("hex");
await store.onTransactionCompleted({ transactionId: txn3, customerId: "ctm_test", priceId: "pri_test", paidTotal: 699, currency: "USD" });
await c.query("update licenses set emailed_at = null, created_at = now() - interval '11 minutes' where paddle_transaction_id = $1", [txn3]);
const txn4 = "txn_" + randomBytes(13).toString("hex");
await store.onTransactionCompleted({ transactionId: txn4, customerId: "ctm_test", priceId: "pri_test", paidTotal: 699, currency: "USD" });
await c.query("update licenses set emailed_at = null where paddle_transaction_id = $1", [txn4]);
out = await cli(["unsent"]);
check(out.includes(txn3) && !out.includes(txn4) && !out.includes(txn), "KD-139: unsent lists the purchase over 10 minutes old, not the newer one, not the refunded one");

const logRows = (await c.query("select action, reason from support_log order by at")).rows;
check(JSON.stringify(logRows.map((r) => r.action)) === JSON.stringify(["release", "resend", "resend", "refund", "refund", "refund", "resend"]), "the log has one line per change, none for no, the partial refund or a check that changed nothing");
check(logRows.every((r) => r.reason), "every log line has its reason");
out = await cli(["find", txn]);
check(out.includes("REFUNDED") && out.includes("Support log:") && out.includes("PC stolen"), "find shows the state and the log");

await c.end();
await db().end();
server.close();
console.log(fails.length ? `\n${fails.length} failed.` : "\nAll passed.");
process.exit(fails.length ? 1 : 0);
