#!/usr/bin/env node
/**
 * Support for one license, run by the owner on his own PC (docs/support.md).
 *
 *   node --env-file=<your env file> scripts/support/license.mjs --live find <email, txn_..., the key or its last 4 characters>
 *   ... --live release <email or txn_...> <PC number> --reason "PC stolen"
 *   ... --live resend  <email or txn_...> --reason "key not arrived"
 *   ... --live resend  <txn_...> --to new@example.com --reason "lost old address, checked in Paddle"
 *   ... --live refund  <email or txn_...> --reason "refunded in Paddle"
 *   ... --live unsent
 *
 * --live is the real shop, --sandbox Paddle's test shop: one of them, always.
 * refund asks Paddle and sets the license as its refunds and chargebacks say (a won chargeback gives
 * the key back; a refund never comes back). unsent lists every purchase older than 10 minutes whose
 * key email Loops hasn't confirmed (KD-139). find and unsent only read. Every change shows what it will do and asks once (type yes), then writes a line
 * to support_log with the time and the reason. If an email has more than one license, add the
 * transaction ID instead.
 *
 * The env file holds DATABASE_URL, LICENSE_KEY_SECRET, and for resend LOOPS_API_KEY and
 * LOOPS_LICENSE_EMAIL_ID, for refund PADDLE_API_KEY. Keep it outside the repo. Nothing here prints
 * a secret or the database address, and the whole key is never shown, only its last 4 characters.
 *
 * Everything goes through src/lib/server/licenseSupport.ts, which uses the site's own functions.
 */
import path from "node:path";
import readline from "node:readline/promises";
import { fileURLToPath } from "node:url";
import { createJiti } from "jiti";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const argv = process.argv.slice(2);
/** An on/off flag: --live, --sandbox. Never takes the next word. */
const bool = (name) => {
  const i = argv.indexOf(`--${name}`);
  if (i >= 0) argv.splice(i, 1);
  return i >= 0;
};
/** A flag with a value: --reason "...". */
const value = (name) => {
  const i = argv.indexOf(`--${name}`);
  if (i < 0) return undefined;
  const v = argv[i + 1];
  argv.splice(i, v === undefined ? 1 : 2);
  return v;
};
const live = bool("live");
const sandbox = bool("sandbox");
const reasonArg = value("reason");
const toArg = value("to");
const [cmd, query, pcArg] = argv;

const usage = `Usage: node --env-file=<file> scripts/support/license.mjs (--live | --sandbox) <find|release|resend|refund> <email, txn_..., key or its last 4> [PC number] [--to <new address>] [--reason "..."]
       node --env-file=<file> scripts/support/license.mjs (--live | --sandbox) unsent`;
const fail = (msg) => {
  console.error(msg);
  process.exit(1);
};
if (live === sandbox) fail(`Say which shop: --live or --sandbox.\n${usage}`);
if (!(cmd === "unsent" || (["find", "release", "resend", "refund"].includes(cmd) && query))) fail(usage);
for (const v of ["DATABASE_URL", "LICENSE_KEY_SECRET"]) if (!process.env[v]) fail(`${v} is not set. Run with --env-file=<your env file>.`);

// The site picks live or sandbox from this (src/lib/paddle.ts), before anything is loaded.
if (live) process.env.NEXT_PUBLIC_KD_DEPLOY_ENV = "production";
else delete process.env.NEXT_PUBLIC_KD_DEPLOY_ENV;

const jiti = createJiti(import.meta.url, {
  alias: { "server-only": path.join(root, "scripts/license/server-only-stub.cjs"), "@": path.join(root, "src") },
  interopDefault: true,
});
const s = await jiti.import(path.join(root, "src/lib/server/licenseSupport.ts"));

const day = (d) => (d ? new Date(d).toISOString().slice(0, 16).replace("T", " ") + " UTC" : "never");
const host = (() => {
  try {
    const h = new URL(process.env.DATABASE_URL).hostname;
    return ["localhost", "127.0.0.1", "::1"].includes(h) ? "a database on this PC" : "the online database";
  } catch {
    return "the database";
  }
})();

function show(l) {
  const state = l.revokedAt ? `${l.revokedReason === "chargeback" ? "CHARGEBACK" : "REFUNDED"} (since ${day(l.revokedAt)})` : "active";
  console.log(`\n${l.email ?? "(no email)"}  ${l.transactionId}`);
  if (!l.keyOk) console.log(`  WARNING: ${s.NOT_THE_KEY.replace(" Nothing was sent.", "")}`);
  console.log(`  ${l.keyOk ? `key ends in ${l.keyEnd}` : "key end can't be shown"}, ${state}, bought ${day(l.createdAt)}${l.paid ? `, paid ${l.paid}` : ""}, key email ${l.emailedAt ? `sent ${day(l.emailedAt)}` : "NOT sent"}`);
  console.log(`  PCs: ${l.inUse} of ${l.max} in use`);
  for (const p of l.pcs) {
    const st = p.releasedAt ? `released ${day(p.releasedAt)}` : "in use";
    console.log(`    PC ${p.n}  ${p.deviceHash.slice(0, 8)}  activated ${day(p.activatedAt)}, last seen ${day(p.lastSeenAt)}, ${st}`);
  }
}

async function ask(question) {
  const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
  const a = (await rl.question(question)).trim();
  rl.close();
  return a;
}

let code = 0;
try {
  console.log(`${live ? "LIVE shop" : "Sandbox"}, ${host}.`);
  const found = cmd === "unsent" ? [] : await s.findLicenses(query);
  if (cmd === "unsent") {
    const rows = await s.unsentPurchases(10);
    if (!rows.length) console.log("Every purchase older than 10 minutes has its key email confirmed by Loops.");
    else {
      console.log(`${rows.length} purchase${rows.length === 1 ? "" : "s"} older than 10 minutes without a confirmed key email:`);
      for (const r of rows) console.log(`  ${r.transactionId}  ${r.email ?? "(no address stored)"}  bought ${day(r.createdAt)}${r.claimedAt ? `, a send started ${day(r.claimedAt)}` : ""}`);
      console.log(`Check Paddle's webhook log for them; if it has given up, send each one with: resend <txn_...> (with --to <address> where no address is stored)`);
      code = 1;
    }
    // KD-199 (round 1Z): what Paddle sold that never reached the site at all.
    if (!process.env.PADDLE_API_KEY) console.log("Paddle's sales not checked: PADDLE_API_KEY isn't in the support file.");
    else {
      const lost = await s.salesWithoutLicense(3);
      if (!lost.length) console.log("Every sale Paddle has from the last 3 days has a license here.");
      else {
        console.log(`${lost.length} sale${lost.length === 1 ? "" : "s"} in Paddle from the last 3 days with NO license here (the site never got Paddle's notice):`);
        for (const t of lost) console.log(`  ${t.id}  bought ${t.createdAt.slice(0, 16).replace("T", " ")} UTC`);
        console.log("Sales of the last 10 minutes are left out: their notice may still be on its way.");
        console.log("In Paddle, Events, Notifications, open the destination's log: a 401 there means PADDLE_WEBHOOK_SECRET in Vercel isn't that destination's secret. Fix it, redeploy, then send each of these notices again from that log. The key then comes by itself.");
        code = 1;
      }
    }
  } else if (!found.length) {
    console.log(`No license for ${query} in the ${live ? "live" : "sandbox"} shop.`);
    // Round 2E: looking by key with a support file whose LICENSE_KEY_SECRET isn't the shop's finds nothing.
    if (!query.includes("@") && !query.startsWith("txn_")) {
      const k = await s.keySecretCheck();
      if (k.total && k.matching < k.total) console.log(`WARNING: this file's LICENSE_KEY_SECRET gives ${k.matching} of the ${k.total} stored keys, so a search by key can miss. ${s.NOT_THE_KEY.replace(" Nothing was sent.", "").replace(/^the key/, "The key")}`);
    }
    code = 1;
  } else {
    found.forEach(show);
    if (cmd === "find") {
      for (const l of found) {
        const logLines = await s.supportLog(l.id);
        if (logLines.length) console.log(`  Support log:\n${logLines.map((x) => `    ${day(x.at)}  ${x.action}: ${x.detail ?? ""} (${x.reason})`).join("\n")}`);
      }
    } else {
      if (found.length > 1) throw new Error(`${found.length} licenses for ${query}. Run it again with the transaction ID.`);
      const lic = found[0];
      let what;
      let pc;
      if (cmd === "release") {
        pc = lic.pcs.find((p) => p.n === Number(pcArg));
        if (!pc) throw new Error(`Say which PC: a number from the list above.`);
        if (pc.releasedAt) throw new Error(`PC ${pc.n} is already released.`);
        what = `Release PC ${pc.n} (${pc.deviceHash.slice(0, 8)}, last seen ${day(pc.lastSeenAt)}). That PC stops working at its next license check (unless it has trial days left) and stays off until its key is typed in again.`;
      } else if (cmd === "resend") {
        // KD-198 and KD-204 (round 1Z): stop before the question, not after it.
        if (lic.revokedAt) throw new Error("this license is refunded; no key to send");
        if (!lic.keyOk) throw new Error(s.NOT_THE_KEY);
        if (typeof toArg !== "string" && !lic.email) throw new Error(s.NO_ADDRESS(lic.transactionId));
        what = typeof toArg === "string" ? `Send the key email to ${toArg}, a NEW address, and keep that address on the purchase (it was ${lic.email}). Only after you checked the transaction number, the card's last 4 digits and the day in Paddle.` : `Send the key email again to ${lic.email}, the address of the purchase. If that address is wrong, type no and run it again with --to <right address>.`;
      } else {
        what = `Ask Paddle about refunds and chargebacks for ${lic.transactionId}, and set the license as they say: refunded only for a full refund or a chargeback, active again for a chargeback Paddle won back.`;
      }
      const reason = typeof reasonArg === "string" && reasonArg.trim() ? reasonArg.trim() : await ask("Why? (goes in the log): ");
      if (!reason) throw new Error("A reason is needed for the log. Nothing was changed.");
      // Round 2E: a reason about a wrong address, with no new one given, would send the key to the wrong one again.
      if (cmd === "resend" && typeof toArg !== "string" && /\b(address|typo|typed|mistyp\w*|misspel\w*|wrong e-?mail)\b/i.test(reason))
        throw new Error(`Your reason speaks of the address, and no new one is given: the key would go to ${lic.email} again. Nothing was sent. Run it again with --to <right address>.`);
      console.log(`\n${what}`);
      if ((await ask("Type yes to do it: ")).toLowerCase() !== "yes") {
        console.log("Nothing was changed.");
      } else if (cmd === "release") {
        const r = await s.releasePc(lic, pc, reason);
        console.log(`Done. ${r.devices.used} of ${r.devices.max} PCs in use now. Logged.`);
      } else if (cmd === "resend") {
        await s.resendKey(lic, reason, typeof toArg === "string" ? toArg : undefined);
        console.log(`Done. The key email is on its way to ${typeof toArg === "string" ? toArg.trim() : lic.email}. Logged.`);
      } else {
        const r = await s.refundIfPaddleSays(lic, reason);
        if (r.changed) console.log(r.revoked ? "Done. Paddle has a full refund or a chargeback: the license is marked refunded. Logged." : "Done. Paddle won the chargeback back: the key works again. Logged.");
        else if (r.revoked) console.log("Not changed: it was already refunded, and Paddle agrees.");
        // KD-193 (round 1Y): made in Paddle, waiting for Paddle's approval, is not "not refunded".
        else if (r.waiting) console.log("Not changed yet: the refund is made, waiting for Paddle's approval. Once Paddle approves it, the key stops working by itself. Run refund again later to check.");
        // KD-272 (round 2E): a partial refund never ends the key, approved or not.
        else if (r.waitingPartial) console.log("Not changed: Paddle has a partial refund for it, waiting for Paddle's approval. A partial refund doesn't end the license: the key keeps working, also once Paddle approves it. To end it, the refund must be for the full amount.");
        else console.log(`Not changed. Paddle has ${r.seen} adjustment${r.seen === 1 ? "" : "s"} for it, none a full refund or a chargeback that stands. Refund it in Paddle first.`);
      }
    }
  }
} catch (err) {
  console.error(`Stopped: ${err instanceof Error ? err.message : String(err)}`);
  code = 1;
} finally {
  await s.closeDb().catch(() => {});
}
process.exit(code);
