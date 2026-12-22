# Checkout and license keys: owner setup

Everything here is done once, in the Vercel, Neon, Paddle and Loops dashboards. Nothing in this list changes the live site: the checkout stays off in production until `LAUNCHED` is true in `src/lib/launch.ts`.

Order: 1 database, 2 secrets, 3 Loops, 4 Paddle, 5 Vercel variables, 6 redeploy, 7 test.

## 1. Database: Neon Postgres (Vercel Marketplace, free)

1. vercel.com > the **kaleodock-site** project > **Storage** tab > **Create Database**.
2. Under Marketplace Database Providers pick **Neon** (Serverless Postgres) > **Continue**.
3. Region: **Washington, D.C., USA (iad1)**, the same as the site's functions. Plan: **Free**. Click **Continue**.
4. Database name: `kaleodock`. Click **Create**.
5. On **Connect Project**: project **kaleodock-site**, environments **Development, Preview, Production** all ticked. Under **Create database branch for deployment**, tick **Preview** (leave Production unticked). Click **Connect**.

What that gives you:
- **Production** uses the database's main branch. Only production deployments ever connect to it.
- **Every preview** gets its own Neon branch (Neon names it after the git branch, `preview/<branch>`), with its own `DATABASE_URL`. Previews never touch production data, and production never sees sandbox purchases.
- The tables are created on each deploy, in that deployment's own database: `npm run build` runs `scripts/db-migrate.mjs` before `next build`, with the build's own `DATABASE_URL` (migrations in `db/migrations/`). The script refuses to run if the build's pooled and direct connection strings point at different databases, and outside a Vercel build it only touches a database on your own machine unless you pass `--remote`.
- Each license row also records `live` or `sandbox`, and production only accepts `live` keys, as a second guard.

A preview branch starts from production's data at the moment it's made (Neon branches copy their parent). Before launch that's empty; after launch, test purchases on a preview still only land in that preview's branch.

## 2. Secrets you make yourself

Two kinds, each made on your own computer (Node 18 or later), one set for Production and one for Preview.

### License key secret

The secret every customer's key is derived from. Run this once for Production and once for Preview:

```bash
node -e "console.log(require('crypto').randomBytes(32).toString('base64'))"
```

The output goes into Vercel as `LICENSE_KEY_SECRET` (step 5). **The Production value must never change after launch**: keys are derived from it, so a new value would make a retried email carry a different key from the one stored. Keep a copy somewhere safe (a password manager). It's separate from the signing key below, so rotating or losing the signing key never changes or exposes anyone's key.

### Signing keys (Ed25519)

These sign the activation tokens the app checks offline. Run this twice (Production, Preview):

```bash
node -e "const k=require('crypto').generateKeyPairSync('ed25519');console.log('PRIVATE (Vercel, secret):',k.privateKey.export({type:'pkcs8',format:'der'}).toString('base64'));console.log('PUBLIC (the app):',k.publicKey.export({type:'spki',format:'der'}).toString('base64'))"
```

- The **PRIVATE** line goes into Vercel as `LICENSE_SIGNING_KEY` (step 5). Never share it, never commit it.
- The **PUBLIC** line is not secret: the app uses it to check activation tokens offline. Keep the Production one for the app build.
- The signing key can be rotated if it ever has to be (a new pair, the new public key in an app update); customers' keys don't change.

## 3. Loops: the license email

1. Loops > **Settings > API** > **Generate key**. Copy it: `LOOPS_API_KEY`.
2. Loops > **Transactional** > **New**. Name: "License key". From: `Kaleo Dock <support@mail.kaleodock.com>`, Reply-to: `support@kaleodock.com`. Subject: `Your Kaleo Dock license key`.
3. Paste the HTML from `emails/license-key.html` (the editor's custom HTML / import option). It uses two data variables, `licenseKey` and `downloadUrl`, written `{DATA_VARIABLE:licenseKey}` and `{DATA_VARIABLE:downloadUrl}`. If your editor shows them differently, insert those two variables with the editor's data variable button in the same places.
4. **Publish**. Copy the transactional ID from the page: `LOOPS_LICENSE_EMAIL_ID`.

### Widget requests to support (round 25, optional)

"Request a widget" on /widgets stores each request in the `widget_requests` table (migration `0003_widget_requests.sql`). To also get each one by email at support@kaleodock.com:

1. Loops > **Transactional** > **New**. Name: "Widget request". From: `Kaleo Dock <support@mail.kaleodock.com>`. Subject: `Widget request: {DATA_VARIABLE:service}`.
2. Paste the HTML from `emails/widget-request.html`. Data variables: `widget`, `service`, `why`, `replyTo` and `requestId` (empty optional answers arrive as "Not given" / "No email left").
3. **Publish**. Copy its transactional ID: `LOOPS_WIDGET_REQUEST_EMAIL_ID`.

Without it the requests are still stored, and no email is sent. A Loops error never fails a request (it's logged as `[widget-request] ... email to support failed`).

## 4. Paddle

Do this twice: in the **sandbox** dashboard (sandbox-vendors.paddle.com) and in the **live** dashboard (vendors.paddle.com).

### Notification destination

1. **Developer tools > Notifications > + New destination**.
2. Description: `Kaleo Dock site (sandbox)` or `Kaleo Dock site (live)`.
3. Notification type: **Webhook**. Usage type: **Platform and simulation** (sandbox) or **Platform** (live).
4. URL:
   - Sandbox: `https://kaleodock-site-git-checkout-zemichael-projects.vercel.app/api/paddle/webhook?x-vercel-protection-bypass=<bypass secret>`. Previews sit behind Vercel's login, so Paddle needs the bypass: Vercel > kaleodock-site > **Settings > Deployment Protection > Protection Bypass for Automation > Add**, copy the secret into the URL.
   - Live: `https://kaleodock.com/api/paddle/webhook`

   The sandbox URL is the `checkout` branch's preview alias. Once this branch is merged and deleted, that address stops answering and sandbox webhooks fail. For testing after the merge, keep a long-lived `sandbox` branch: create it from main (`git switch -c sandbox origin/main && git push -u origin sandbox`), bring it up to date from main whenever you want to test, and point the sandbox destination at `https://kaleodock-site-git-sandbox-zemichael-projects.vercel.app/api/paddle/webhook?x-vercel-protection-bypass=<secret>`. Its previews get their own Neon branch like any other.
5. Events: tick **transaction.completed**, **adjustment.created**, **adjustment.updated**. Nothing else.
6. **Save destination**. Open it again (... > Edit destination) and copy the **secret key** (`pdl_ntfset_...`): `PADDLE_WEBHOOK_SECRET`.

### API key (to read the buyer's email)

Webhooks only carry the customer ID, so the site asks Paddle for the email once per purchase.

1. **Developer tools > Authentication > API keys > + New API key**.
2. Name: `kaleodock-site`. Permissions: **Customers: Read** and **Transactions: Read** only (the webhook reads the buyer's email; /thanks verifies the transaction before it shows the key).
3. Save and copy the key: `PADDLE_API_KEY` (sandbox keys start `pdl_sdbx_apikey_`, live `pdl_live_apikey_`).

## 5. Vercel environment variables

vercel.com > kaleodock-site > **Settings > Environment Variables**. Add each as **Sensitive**.

| Name | What it is | Where it comes from | Production | Preview |
|---|---|---|---|---|
| `PADDLE_WEBHOOK_SECRET` | Checks that webhooks really come from Paddle | Paddle > Notifications > destination secret (step 4) | live destination's secret | sandbox destination's secret |
| `PADDLE_API_KEY` | Reads the buyer's email and verifies the transaction on /thanks | Paddle > API keys, Customers: Read and Transactions: Read (step 4) | live key | sandbox key |
| `LOOPS_API_KEY` | Sends the license email | Loops > Settings > API (step 3) | yes | same key |
| `LOOPS_LICENSE_EMAIL_ID` | Which Loops email to send | Loops > Transactional > the email's ID (step 3) | yes | same ID |
| `LOOPS_WIDGET_REQUEST_EMAIL_ID` (optional) | Emails each widget request to support@kaleodock.com | Loops > Transactional > the widget request email's ID (step 3) | yes | optional (same ID) |
| `LICENSE_KEY_SECRET` | The secret license keys are derived from. Never change Production's after launch | Your computer (step 2), 32 random bytes | its own value | its own value |
| `LICENSE_SIGNING_KEY` | Signs activation tokens | Your computer (step 2), the PRIVATE line | Production pair | Preview pair |
| `DATABASE_URL` | The database | Added by the Neon integration (step 1) | main branch, automatic | each preview's own branch, automatic |
| `NEXT_PUBLIC_DOWNLOAD_URL` | The installer link in the email, /thanks and the trial buttons | Where you host `KaleoDock-Setup.exe` | required at launch (the production build fails without it once LAUNCHED is on) | optional |

Development: only if you run the site locally with real services; otherwise leave it out.

## 6. Redeploy

Deployments > the latest `checkout` deployment > ... > **Redeploy** (without the build cache). The build log should show `[db] applied 0001_licenses.sql`.

## 7. Test on the preview (sandbox)

1. Open `https://kaleodock-site-git-checkout-zemichael-projects.vercel.app/?checkout=1`. The buttons say Buy and Download free trial (only on previews; production ignores `?checkout=1`).
2. Click **Buy Kaleo Dock**. The Paddle sandbox overlay opens at $6.99.
3. Pay with your own email and Paddle's test card: `4242 4242 4242 4242`, any future expiry, CVC `100`, any name. You land on /thanks.
4. Paddle sandbox > Developer tools > Notifications > the destination > **Logs**: `transaction.completed` answered **200**.
5. The license email arrives (check spam). Copy the key.
6. Activate three devices, then a fourth (replace KEY):

```bash
for d in pc-one-0001 pc-two-0002 pc-three-0003 pc-four-0004; do curl -s -X POST https://kaleodock-site-git-checkout-zemichael-projects.vercel.app/api/license/activate -H 'content-type: application/json' -H 'x-vercel-protection-bypass: <bypass secret>' -d "{\"key\":\"KEY\",\"deviceId\":\"$d\"}"; echo; done
```

Expected: three `{"ok":true,"token":...}`, then `{"ok":false,"error":"device_limit",...}`.

7. Paddle sandbox > **Transactions** > the purchase > **Refund** > full amount. When it shows approved, Notifications logs show `adjustment.updated` 200. (A refund counts as full when every refunded item is "full" or the refunded total equals what was paid; Paddle's top-level `type` can say "partial" for a full refund made in the dashboard, so it isn't used on its own. A partial refund leaves the key working.)
8. Validate again (same command with `/api/license/validate` and `pc-one-0001`): `{"ok":false,"error":"revoked"}`.
9. Optional, in Neon (Vercel > Storage > kaleodock > Open in Neon > SQL Editor): `select paddle_transaction_id, email, price_id, created_at, emailed_at, revoked_at from licenses;` One row, `revoked_at` set. No key in it, only `key_hash`.

## For the app later

- `POST /api/license/activate`, `/deactivate`, `/validate`, all with JSON `{ "key": "KD-XXXX-XXXX-XXXX-XXXX", "deviceId": "<anonymous id, 8 to 128 of A-Z a-z 0-9 - _>" }`. Nothing else is read or stored.
- Answers: `200 {ok:true, token, expiresAt, devices:{used,max}}`; errors `400 invalid_request`, `404 invalid_key` / `not_activated`, `403 revoked`, `409 device_limit`, `429 rate_limited`, `503 unavailable`.
- Token: `base64url(JSON payload).base64url(Ed25519 signature of the first part)`. Payload `{v:1, lic, dev, env, max, iat, exp}` (`dev` is the sha256 of `"device:" + deviceId`, `env` is `live` or `sandbox`, `exp` is 30 days). The app checks the signature with the public key from step 2 and that `env` is `live`.
- **Re-checking**: the app calls `/api/license/validate` at least once a day whenever it has a connection, and keeps the fresh token it gets back. The 30 days are only the limit for a PC that stays offline: a refunded key stops on a connected PC within a day, and on an offline PC at the latest when its token runs out. Answers of `revoked` or `invalid_key` switch the license off at once; network errors and `503` don't (the token stands until it expires).
