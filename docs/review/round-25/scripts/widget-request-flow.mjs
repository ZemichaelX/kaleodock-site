// Round 25: POST /api/widget-request end to end on a local production build.
//
// - A local Postgres with the widget_requests table (node scripts/db-migrate.mjs).
// - A mock of Loops transactional on 127.0.0.1:4012 (KD_TEST_LOOPS_API, ignored by
//   production builds). It can be told to answer 500.
// - The script starts `next start` itself, twice, because the Loops variables are read
//   per request from the server's environment:
//     run A: LOOPS_API_KEY and LOOPS_WIDGET_REQUEST_EMAIL_ID set (fake test values)
//     run B: neither set (the email is skipped)
//
// Build first (`npx next build`), then from the repo root:
//   PORT=3414 DATABASE_URL=postgres://postgres@localhost:5545/kd?host=/var/tmp/kdpg-b \
//     node docs/review/round-25/scripts/widget-request-flow.mjs
import http from "node:http";
import { spawn } from "node:child_process";
import pg from "pg";

const PORT = Number(process.env.PORT || 3414);
const BASE = `http://localhost:${PORT}`;
const DATABASE_URL = process.env.DATABASE_URL;
if (!DATABASE_URL) throw new Error("DATABASE_URL is not set");
const db = new pg.Client({ connectionString: DATABASE_URL });
await db.connect();

const results = [];
const check = (name, ok, info = "") => {
  results.push(!!ok);
  console.log(`${ok ? "PASS" : "FAIL"}  ${name}${info ? `  (${info})` : ""}`);
};
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// ---- the Loops mock ----
const emails = [];
let loopsStatus = 200;
const mock = http
  .createServer((req, res) => {
    let body = "";
    req.on("data", (c) => (body += c));
    req.on("end", () => {
      if (req.method === "POST" && req.url === "/api/v1/transactional") {
        emails.push({ auth: req.headers.authorization, idem: req.headers["idempotency-key"], body: JSON.parse(body) });
        res.writeHead(loopsStatus, { "content-type": "application/json" });
        return res.end(JSON.stringify(loopsStatus === 200 ? { success: true } : { success: false, message: "mock failure" }));
      }
      res.writeHead(404);
      res.end();
    });
  })
  .listen(4012);

// ---- the server ----
let server = null;
let serverLog = "";
async function start(env) {
  serverLog = "";
  server = spawn(process.execPath, ["node_modules/next/dist/bin/next", "start", "-p", String(PORT)], {
    detached: true,
    env: { ...process.env, DATABASE_URL, KD_TEST_LOOPS_API: "http://127.0.0.1:4012", LOOPS_API_KEY: "", LOOPS_WIDGET_REQUEST_EMAIL_ID: "", ...env },
    stdio: ["ignore", "pipe", "pipe"],
  });
  server.stdout.on("data", (d) => (serverLog += d));
  server.stderr.on("data", (d) => (serverLog += d));
  for (let i = 0; i < 120; i++) {
    try {
      const r = await fetch(`${BASE}/api/widget-request`, { method: "GET" });
      if (r.status) return;
    } catch {}
    await sleep(500);
  }
  throw new Error("next start didn't come up");
}
async function stop() {
  if (!server) return;
  const done = new Promise((r) => server.once("exit", r));
  process.kill(-server.pid, "SIGTERM"); // next start and its worker
  await done;
  server = null;
  // Make sure the port is free before the next run.
  for (let i = 0; i < 40; i++) {
    try {
      await fetch(BASE);
    } catch {
      return;
    }
    await sleep(250);
  }
}

// Each check from its own caller address, so the per-caller limit doesn't mix tests.
let ip = 10;
const post = async (body, from = `10.25.0.${ip++}`, raw = false) => {
  const r = await fetch(`${BASE}/api/widget-request`, {
    method: "POST",
    headers: { "content-type": "application/json", "x-real-ip": from },
    body: raw ? body : JSON.stringify(body),
  });
  return { status: r.status, body: await r.json().catch(() => null), cache: r.headers.get("cache-control") };
};
const rows = async () => (await db.query("select * from widget_requests order by created_at")).rows;
const VALID = {
  widget: "My weekly running distance and the next planned run.",
  service: "Strava",
  why: "I check it every morning before work. One glance at the dock would save opening the app.",
  email: "Sam@Example.com",
  website: "",
};

try {
  await db.query("delete from widget_requests");

  // ---- Run A: Loops on ----
  console.log("\n# Run A: LOOPS_WIDGET_REQUEST_EMAIL_ID set");
  await start({ LOOPS_API_KEY: "loops_test_key_r25", LOOPS_WIDGET_REQUEST_EMAIL_ID: "tx_widget_request_r25" });

  let r = await post(VALID);
  let stored = await rows();
  check("a valid request: 200 { ok: true }", r.status === 200 && r.body?.ok === true, JSON.stringify(r.body));
  check("answers are never cached", r.cache === "no-store", r.cache);
  check("the row is stored with all four answers", stored.length === 1 && stored[0].widget === VALID.widget && stored[0].service === "Strava" && stored[0].why === VALID.why && stored[0].email === "sam@example.com");
  check("the row has an id and created_at", stored[0]?.id && stored[0]?.created_at instanceof Date);
  const mail = emails[0];
  check("Loops was called once, to support@kaleodock.com", emails.length === 1 && mail.body.email === "support@kaleodock.com", mail && mail.body.email);
  check("with the widget request template and the server's key", mail?.body.transactionalId === "tx_widget_request_r25" && mail?.auth === "Bearer loops_test_key_r25");
  check(
    "the answers are its dataVariables",
    mail?.body.dataVariables.widget === VALID.widget && mail.body.dataVariables.service === "Strava" && mail.body.dataVariables.why === VALID.why && mail.body.dataVariables.replyTo === "sam@example.com" && mail.body.dataVariables.requestId === stored[0].id,
    mail && JSON.stringify(Object.keys(mail.body.dataVariables)),
  );
  check("one email per request (idempotency key is the row id)", mail?.idem === `widget-request-${stored[0]?.id}`, mail?.idem);

  r = await post({ widget: "Today's tide times" });
  stored = await rows();
  check("only the widget answer: 200, optional fields stored as null", r.status === 200 && stored.length === 2 && stored[1].service === null && stored[1].why === null && stored[1].email === null);
  check("empty optional answers read as Not given in the email", emails[1]?.body.dataVariables.service === "Not given" && emails[1]?.body.dataVariables.replyTo === "No email left");

  const before = { rows: (await rows()).length, emails: emails.length };
  r = await post({ ...VALID, website: "https://spam.example" });
  check("honeypot filled: the same 200 { ok: true }", r.status === 200 && r.body?.ok === true, JSON.stringify(r.body));
  check("honeypot: no row stored", (await rows()).length === before.rows);
  check("honeypot: no Loops call", emails.length === before.emails);

  r = await post({ ...VALID, widget: "   " });
  check("no widget answer: 400 invalid_request, fields.widget = required", r.status === 400 && r.body?.error === "invalid_request" && r.body?.fields?.widget === "required", JSON.stringify(r.body));
  r = await post({ ...VALID, email: "not-an-email" });
  check("a bad email: 400, fields.email = invalid", r.status === 400 && r.body?.fields?.email === "invalid", JSON.stringify(r.body));
  r = await post({ ...VALID, widget: "x".repeat(501) });
  check("a widget answer over 500 characters: 400, too_long", r.status === 400 && r.body?.fields?.widget === "too_long");
  r = await post({ ...VALID, service: "s".repeat(121), why: "w".repeat(1001) });
  check("service over 120 and why over 1000: 400, both too_long", r.status === 400 && r.body?.fields?.service === "too_long" && r.body?.fields?.why === "too_long");
  r = await post("{not json", undefined, true);
  check("not JSON: 400 invalid_request", r.status === 400 && r.body?.error === "invalid_request");
  r = await post(JSON.stringify({ ...VALID, why: "w".repeat(20000) }), undefined, true);
  check("a body over 16 KB: 400", r.status === 400);
  check("nothing invalid was stored or emailed", (await rows()).length === before.rows && emails.length === before.emails);

  const codes = [];
  for (let i = 0; i < 7; i++) codes.push((await post({ widget: `Rate limit probe ${i}` }, "10.25.9.9")).status);
  check("one caller: 5 requests, then 429", codes.join(",") === "200,200,200,200,200,429,429", codes.join(","));
  r = await post({ widget: "Another caller" }, "10.25.9.10");
  check("another caller is not limited", r.status === 200);
  r = await post({ widget: "Rate limit probe 8" }, "10.25.9.9");
  check("the 429 says rate_limited", r.status === 429 && r.body?.error === "rate_limited", JSON.stringify(r.body));
  check("refused requests stored nothing", (await db.query("select count(*)::int n from widget_requests where widget like 'Rate limit probe%'")).rows[0].n === 5);

  loopsStatus = 500;
  const n = (await rows()).length;
  r = await post({ widget: "Loops is down", service: "Mock" });
  check("Loops answers 500: the request still gets 200", r.status === 200 && r.body?.ok === true, JSON.stringify(r.body));
  check("Loops answers 500: the row is stored", (await rows()).length === n + 1);
  check("Loops answers 500: Loops was called", emails.at(-1)?.body.dataVariables.widget === "Loops is down");
  await sleep(300);
  check("the failure is logged without the answers", /\[widget-request\] .* email to support failed/.test(serverLog) && !serverLog.includes("Loops is down"));
  loopsStatus = 200;
  check("no email address or answer is in the server log", !/sam@example\.com|Sam@Example\.com|running distance/.test(serverLog));
  await stop();

  // ---- Run B: Loops off ----
  console.log("\n# Run B: LOOPS_WIDGET_REQUEST_EMAIL_ID unset");
  await start({ LOOPS_API_KEY: "loops_test_key_r25" });
  const m = { rows: (await rows()).length, emails: emails.length };
  r = await post({ ...VALID, widget: "Loops is off" });
  check("Loops off: 200 { ok: true }", r.status === 200 && r.body?.ok === true);
  check("Loops off: the row is stored", (await rows()).length === m.rows + 1);
  check("Loops off: no Loops call", emails.length === m.emails);
  check("Loops off: nothing logged", !/widget-request/.test(serverLog), serverLog.trim().split("\n").at(-1));
  await stop();

  // ---- Run C: the database is down ----
  console.log("\n# Run C: the database refuses");
  await start({ DATABASE_URL: "postgres://postgres@localhost:5599/kd?host=/var/tmp/kdpg-none", LOOPS_API_KEY: "loops_test_key_r25", LOOPS_WIDGET_REQUEST_EMAIL_ID: "tx_widget_request_r25" });
  const e = emails.length;
  r = await post(VALID);
  check("no database: 500 { ok: false, error: unavailable }", r.status === 500 && r.body?.error === "unavailable", JSON.stringify(r.body));
  check("no database: no Loops call", emails.length === e);
  await sleep(300);
  check("logged as store failed, without the answers", /\[widget-request\] store failed/.test(serverLog) && !serverLog.includes("sam@example.com"));
  await stop();
} finally {
  await stop().catch(() => {});
  mock.close();
  await db.end();
}

const passed = results.filter(Boolean).length;
console.log(`\n${passed} of ${results.length} checks pass`);
process.exit(passed === results.length ? 0 : 1);
