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
const mails = [];
const server = http.createServer((req, res) => {
  let body = "";
  req.on("data", (c) => (body += c));
  req.on("end", () => {
    res.setHeader("content-type", "application/json");
    if (req.url.startsWith("/customers/")) return res.end(JSON.stringify({ data: { email: "Buyer@Example.com" } }));
    if (req.url.startsWith("/adjustments")) return res.end(JSON.stringify({ data: adjustments }));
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
const cli = (args, input = "") =>
  new Promise((resolve) => {
    const p = spawn(process.execPath, [path.join(root, "scripts/support/license.mjs"), "--sandbox", ...args], { env: process.env });
    let out = "";
    p.stdout.on("data", (d) => (out += d));
    p.stderr.on("data", (d) => (out += d));
    p.on("close", () => resolve(out));
    p.stdin.end(input);
  });

const c = new pg.Client({ connectionString: url });
await c.connect();
await c.query("truncate support_log, activations, licenses cascade");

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

out = await cli(["release", txn, "2", "--reason", "PC stolen"], "no\n");
check(out.includes("Nothing was changed.") && (await store.activate(key, dev(4))).error === "device_limit", "release answered no: nothing changes");
out = await cli(["release", txn, "2", "--reason", "PC stolen"], "yes\n");
check(out.includes("2 of 3 PCs in use now"), "release answered yes: PC 2 is freed");
check((await store.activate(key, dev(4))).ok === true, "the fourth PC activates after the release");
check((await store.validate(key, dev(2))).error === "not_activated", "the released PC is told it was taken off");

out = await cli(["resend", "buyer@example.com", "--reason", "key not arrived"], "yes\n");
check(mails.length === 2 && mails[1].body.dataVariables.licenseKey === key && mails[1].idem !== mails[0].idem, "resend sends the same key again, with its own idempotency key");
check(mails[1].body.email === "Buyer@Example.com", "resend goes to the purchase's address");

adjustments = [{ action: "refund", status: "approved", type: "partial", transaction_id: txn, items: [{ type: "partial" }], totals: { total: "300", currency_code: "USD" } }];
out = await cli(["refund", txn, "--reason", "asked for a refund"], "yes\n");
check(out.includes("Not changed.") && (await store.validate(key, dev(1))).ok === true, "a partial refund leaves the license as it is");
adjustments.push({ action: "refund", status: "approved", type: "partial", transaction_id: txn, items: [{ type: "full" }], totals: { total: "699", currency_code: "USD" } });
out = await cli(["refund", txn, "--reason", "refunded in Paddle"], "yes\n");
check(out.includes("marked refunded") && (await store.validate(key, dev(1))).error === "revoked", "a full refund in Paddle marks it refunded, and the app is told");
check((await cli(["resend", txn, "--reason", "x"], "yes\n")).includes("refunded; no key to send"), "a refunded license sends no key");

const logRows = (await c.query("select action, reason from support_log order by at")).rows;
check(JSON.stringify(logRows.map((r) => r.action)) === JSON.stringify(["release", "resend", "refund"]), "the log has one line per change, none for no or for the partial refund");
check(logRows.every((r) => r.reason), "every log line has its reason");
out = await cli(["find", txn]);
check(out.includes("REFUNDED") && out.includes("Support log:") && out.includes("PC stolen"), "find shows the state and the log");

await c.end();
await db().end();
server.close();
console.log(fails.length ? `\n${fails.length} failed.` : "\nAll passed.");
process.exit(fails.length ? 1 : 0);
