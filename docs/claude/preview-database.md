# Proposal: one shared Neon branch for every preview (not applied)

Written 2026-12-22, after #39's Vercel preview failed on every commit. Nothing here is applied: these are settings the owner changes in Vercel and Neon, plus doc updates after the switch.

## Why previews keep failing
- The Neon integration makes a database branch per preview deployment, `preview/<git branch>`, from `main`.
- The Neon free plan allows 10 branches, `main` included.
- Ten open PRs (#30 to #39) plus `main` need 11, so the last PR opened (#39) gets no branch and its deployment fails. The code builds fine.
- The cleanup workflow (`.github/workflows/neon-preview-cleanup.yml`, round 44) only frees a branch when a PR closes. It can't help while ten PRs are open, so this comes back whenever ten PRs are open at once. This is the second time: PR #29 failed the same way in round 44.

## What a preview uses the database for
The site has three tables (`db/migrations/0001` to `0003`, all already on `main`):

| Table | Written by | Read by | On a preview, before launch |
|---|---|---|---|
| `licenses` | `/api/paddle/webhook` (sandbox purchase, refund) | `/api/license/key` (/thanks), `/api/license/activate`, `validate`, `deactivate` | Only reached with `?checkout=1` and a sandbox purchase |
| `activations` | `/api/license/activate`, `deactivate` | `validate` | Only with a sandbox key |
| `widget_requests` | `/api/widget-request` (Request a widget form) | Nothing on the site (read by us in Neon) | Each test submission adds a row |

The build also runs `scripts/db-migrate.mjs` (in `npm run build`) against the deployment's own `DATABASE_URL`. If there's no URL it skips; if the pooled and direct URLs point at different endpoints it refuses.

## Does any PR need its own data?
No. Checked for #30 to #39:
- No PR adds or changes a migration. All three tables are on `main`; #30 and #37 change server code (webhook, price, license tokens and the public key route), not the schema.
- Paddle's sandbox sends every webhook to one fixed preview address (docs/claude/checkout-setup.md, step 4: the `checkout` branch alias, later a long-lived `sandbox` branch). A sandbox purchase therefore only ever lands in that one deployment's database. On every other PR preview, /thanks and the license endpoints can't see it today.
- Widget requests are test rows either way.

So a shared branch loses nothing. It actually helps: with one shared preview database, a sandbox purchase is visible on every preview's /thanks and license endpoints, not just one alias.

When would a PR need its own branch? Only if it adds a migration that isn't additive (drops or renames a column) while other open previews still run the old code. Every migration so far is additive (`create table if not exists`, `add column if not exists`). If that case comes up, give that one PR its own branch by hand (below), not every PR.

## The change, step by step (owner)
1. **Neon: create the shared branch.** Neon console > project `hidden-resonance-33272149` > Branches > New branch. Name `preview`, parent `main`, from current data. Do this before launch, while `main` has no customer rows: a Neon branch is a copy of its parent at that moment, and later changes on `main` don't flow into it, so real customer data never reaches previews.
2. **Neon: copy its two connection strings** (Branch `preview` > Connection details, database `kaleodock`): the pooled one (host ends `-pooler`) and the direct one.
3. **Vercel: stop per-preview branches.** In the Neon integration's project settings (Vercel > kaleodock-site > Storage > the Neon database `kaleodock` > Projects or Settings, where "Create database branch for deployment" was ticked in setup step 1): untick **Preview** under "Create database branch for deployment", and untick the **Preview** environment for this project, so the integration stops writing Preview variables. Keep Production on `main`. The labels may differ slightly from these; the two switches to turn off are "branch per Preview deployment" and "the integration manages the Preview environment's variables". Unticking only the first could leave previews pointing at `main`, which must not happen.
4. **Vercel: set the Preview variables by hand.** Vercel > kaleodock-site > Settings > Environment Variables, scope **Preview** only, all branches:
   - `DATABASE_URL` = the pooled string from step 2
   - `DATABASE_URL_UNPOOLED` = the direct string from step 2

   Mark both Sensitive. Remove any other Preview-scoped `PG*` or `POSTGRES_*` variables the integration left behind, so nothing points at `main` from a preview.
5. **Redeploy one preview** (or push to any PR) and check its build log for `[db] preview: migrating ep-...` and `[db] up to date (3 migrations)`, with the endpoint id of the `preview` branch, not `main`'s.
6. **Neon: delete the old `preview/*` branches** once every open PR has redeployed on the shared branch (an old deployment that still points at its own branch would lose its database). This frees the plan: `main` plus `preview` is 2 of 10.
7. **Paddle sandbox (optional):** the sandbox webhook destination can stay on one alias; any preview now sees its purchases.

## A PR that needs its own data (rare)
Neon > New branch `pr-<number>` from `preview`. Vercel > Environment Variables > Preview > **Git branch: that PR's branch** > `DATABASE_URL` and `DATABASE_URL_UNPOOLED` for it (a branch-specific value overrides the shared one). Delete both when the PR closes.

## After the switch (docs and code, one small PR)
- docs/claude/checkout-setup.md step 1: "Every preview gets its own Neon branch" becomes "Every preview shares the `preview` branch", with steps 1 to 4 above.
- `scripts/db-migrate.mjs` header comment: "each Preview: its own Neon branch" becomes "each Preview: the shared `preview` branch". The script itself needs no change: two builds at once already wait on its advisory lock, and each migration runs once (`schema_migrations`).
- Migrations rule, in the same doc: additive only while previews share a branch; a breaking change gets its own branch first.
- `.github/workflows/neon-preview-cleanup.yml` can stay as it is: with no `preview/<branch>` left it finds nothing and passes. Remove it later if it's never needed again.
