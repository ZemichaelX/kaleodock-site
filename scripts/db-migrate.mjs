// Applies db/migrations/*.sql in order, once each (tracked in schema_migrations).
// Runs before `next build` on Vercel (package.json "build"); without a database URL it
// does nothing, so builds without a database still work. Locally:
//   DATABASE_URL=postgres://... node scripts/db-migrate.mjs
import fs from "node:fs";
import path from "node:path";
import pg from "pg";

const url = process.env.DATABASE_URL_UNPOOLED || process.env.DATABASE_URL;
if (!url) {
  console.log("[db] no DATABASE_URL: migrations skipped");
  process.exit(0);
}
const dir = path.join(process.cwd(), "db", "migrations");
const files = fs.readdirSync(dir).filter((f) => f.endsWith(".sql")).sort();
const client = new pg.Client({ connectionString: url });
await client.connect();
try {
  await client.query("create table if not exists schema_migrations (name text primary key, applied_at timestamptz not null default now())");
  // One runner at a time (parallel builds share the database).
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
