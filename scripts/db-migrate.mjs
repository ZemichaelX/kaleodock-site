// Applies db/migrations/*.sql in order, once each (tracked in schema_migrations).
//
// On Vercel it runs before `next build` (package.json "build") against the database of
// the deployment being built, and nothing else: the build's own DATABASE_URL, which the
// Neon integration sets per deployment (Production: the main branch; each Preview: its
// own Neon branch). It never reads another environment's variables.
//
// Locally it only touches a database on this machine, unless you pass --remote on purpose:
//   DATABASE_URL=postgres://localhost/kd node scripts/db-migrate.mjs
import fs from "node:fs";
import path from "node:path";
import pg from "pg";

const onVercel = process.env.VERCEL === "1";
const deployment = process.env.VERCEL_ENV || "local";
const url = process.env.DATABASE_URL_UNPOOLED || process.env.DATABASE_URL;

if (!url) {
  console.log(`[db] ${deployment}: no DATABASE_URL, migrations skipped`);
  process.exit(0);
}

const host = (u) => {
  try {
    return new URL(u).hostname;
  } catch {
    return "";
  }
};
// Neon's pooled and direct hosts differ only by "-pooler": both must be the same endpoint
// (the same Neon branch), or this build's variables are mixed up and nothing runs.
const endpoint = (u) => host(u).replace("-pooler", "");
if (process.env.DATABASE_URL && process.env.DATABASE_URL_UNPOOLED && endpoint(process.env.DATABASE_URL) !== endpoint(process.env.DATABASE_URL_UNPOOLED)) {
  console.error("[db] DATABASE_URL and DATABASE_URL_UNPOOLED point at different databases; refusing to migrate");
  process.exit(1);
}
const local = ["localhost", "127.0.0.1", "::1"].includes(host(url));
if (!onVercel && !local && !process.argv.includes("--remote")) {
  console.error(`[db] ${host(url)} is not on this machine. Outside a Vercel build, pass --remote to migrate it on purpose.`);
  process.exit(1);
}

const dir = path.join(process.cwd(), "db", "migrations");
const files = fs.readdirSync(dir).filter((f) => f.endsWith(".sql")).sort();
const client = new pg.Client({ connectionString: url });
await client.connect();
try {
  console.log(`[db] ${deployment}: migrating ${endpoint(url) || "database"}`);
  await client.query("create table if not exists schema_migrations (name text primary key, applied_at timestamptz not null default now())");
  // One runner at a time (two builds of the same deployment can overlap).
  await client.query("select pg_advisory_lock(727301)");
  const done = new Set((await client.query("select name from schema_migrations")).rows.map((r) => r.name));
  for (const f of files) {
    if (done.has(f)) continue;
    const sql = fs.readFileSync(path.join(dir, f), "utf8");
    await client.query("begin");
    try {
      await client.query(sql);
      await client.query("insert into schema_migrations (name) values ($1)", [f]);
      await client.query("commit");
      console.log(`[db] applied ${f}`);
    } catch (err) {
      await client.query("rollback");
      throw err;
    }
  }
  console.log(`[db] up to date (${files.length} migrations)`);
} finally {
  await client.end();
}
