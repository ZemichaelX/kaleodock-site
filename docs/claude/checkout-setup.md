# Checkout and license keys: owner setup

Everything here is done once, in the Vercel, Neon, Paddle and Loops dashboards. Nothing in this list changes the live site: the checkout stays off in production until `LAUNCHED` is true in `src/lib/launch.ts`.

Order: 1 database, 2 secrets, 3 Loops, 4 Paddle, 5 Vercel variables, 6 redeploy, 7 test.

## 1. Database: Neon Postgres (Vercel Marketplace, free until launch)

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

**Plan (KD-196, round 1Z):** Free is enough until launch. From launch day the shop needs Neon's paid **Launch** plan (it has no monthly minimum): on Free, the month's compute hours can run out once a few hundred PCs check their license each day (previews use the same hours), and Neon then suspends the database until the next month, so no keys and no activations. In Neon's billing settings, set a spending alert. launch-day.md, **Plans that a shop needs**.

A preview branch starts from production's data at the moment it's made (Neon branches copy their parent). Before launch that's empty; after launch, test purchases on a preview still only land in that preview's branch.

## 2. Secrets you make yourself

Two kinds, each made on your own computer (Node 20.6 or later: launch-day.md, "Before you start"), one set for Production and one for Preview.

### License key secret

The secret every customer's key is derived from. Run this once for Production and once for Preview:

```bash
node -e "console.log(require('crypto').randomBytes(32).toString('base64'))"
```

The output goes into Vercel as `LICENSE_KEY_SECRET` (step 5). **The Production value must never change after launch**: keys are derived from it, so a new value would make a retried email carry a different key from the one stored. Keep a copy in your password manager (launch-day.md, "Before you start"). It's separate from the signing key below, so rotating or losing the signing key never changes or exposes anyone's key.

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
3. **Upload the coded mail as MJML** (KD-203, round 1Z, checked in Loops' own docs on 24 Dec: loops.so/docs/creating-emails/uploading-custom-email). Loops takes a hand-coded mail only as MJML, in a ZIP holding a file named exactly `index.mjml` and an `img` folder; it doesn't take pasted HTML. The mail is ready in `emails/loops/license-key/index.mjml`. It has no pictures, so next to it make an empty folder named `img` (git can't keep an empty folder). Select `index.mjml` and `img` (not the folder around them), right-click, Send to, Compressed (zipped) folder. In the email's editor, choose **Code styling** in the editor panel, pick that ZIP, **Upload**. It uses two data variables, written `{DATA_VARIABLE:licenseKey}` and `{DATA_VARIABLE:downloadUrl}` (the button's link), as Loops writes them for transactional mail. `emails/license-key.html` is the same mail as plain HTML, for reading it in a browser. Preview text: "Your key, the download, and how to activate it."
4. **Publish**. Loops sends only a published transactional email; before that, the API answers 400 and no key email goes out. Copy the transactional ID from the page: `LOOPS_LICENSE_EMAIL_ID`. On the Publish page, **Show payload** lists the data variables the email expects: they must be `licenseKey` and `downloadUrl`. The launch day's test purchase (launch-day.md, **The test purchase**) is what shows the mail arrives with both.

### Widget requests to support (round 25, optional)

"Request a widget" on /widgets stores each request in the `widget_requests` table (migration `0003_widget_requests.sql`). To also get each one by email at support@kaleodock.com:

1. Loops > **Transactional** > **New**. Name: "Widget request". From: `Kaleo Dock <support@mail.kaleodock.com>`. Subject: `Widget request: {DATA_VARIABLE:service}`.
2. Upload `emails/loops/widget-request/` as a ZIP through **Code styling**, as in the step above (`emails/widget-request.html` is the same mail as plain HTML). Data variables: `widget`, `service`, `why`, `replyTo` and `requestId` (empty optional answers arrive as "Not given" / "No email left").
3. **Publish**. Copy its transactional ID: `LOOPS_WIDGET_REQUEST_EMAIL_ID`.

Without it the requests are still stored, and no email is sent. A Loops error never fails a request (it's logged as `[widget-request] ... email to support failed`).

## 4. Paddle

Do this twice: in the **sandbox** dashboard (sandbox-vendors.paddle.com) and in the **live** dashboard (vendors.paddle.com).

### Notification destination

1. **Events > Notifications > + New destination**.
2. Description: `Kaleo Dock site (sandbox)` or `Kaleo Dock site (live)`.
3. Notification type: **Webhook**. Usage type: **Platform and simulation** (sandbox) or **Platform** (live).
4. URL:
   - Sandbox: `https://kaleodock-site-git-checkout-zemichael-projects.vercel.app/api/paddle/webhook?x-vercel-protection-bypass=<bypass secret>`. Previews sit behind Vercel's login, so Paddle needs the bypass: Vercel > kaleodock-site > **Settings > Deployment Protection > Protection Bypass for Automation > Add**, copy the secret into the URL.
   - Live: `https://kaleodock.com/api/paddle/webhook`

   The sandbox URL is the `checkout` branch's preview alias. Once this branch is merged and deleted, that address stops answering and sandbox webhooks fail. For testing after the merge, keep a long-lived `sandbox` branch: create it from main (`git switch -c sandbox origin/main && git push -u origin sandbox`), bring it up to date from main whenever you want to test, and point the sandbox destination at `https://kaleodock-site-git-sandbox-zemichael-projects.vercel.app/api/paddle/webhook?x-vercel-protection-bypass=<secret>`. Its previews get their own Neon branch like any other.
5. Events: tick **transaction.completed**, **adjustment.created**, **adjustment.updated**. Nothing else.
6. **Save destination**. Open it again (... > Edit destination) and copy the **secret key** (`pdl_ntfset_...`): `PADDLE_WEBHOOK_SECRET`.

### A second destination, by email (round 1Z, live only)

**+ New destination**, type **Email**, to your own address, with **adjustment.created** (refunds and disputes) and **api_key.expiring** (Paddle's warning 7 days before an API key ends). Nothing else reads it: it is how you hear of a dispute and of a key that is about to stop working.

### API key (to read the buyer's email)

Webhooks only carry the customer ID, so the site asks Paddle for the email once per purchase. The support tool (docs/support.md) reads a purchase's refunds with the same key.

1. **My account > Settings > Authentication > New API key**.
2. Name: `kaleodock-site`. Permissions: **Customers: Read**, **Transactions: Read** and **Adjustments: Read** only (the webhook reads the buyer's email; /thanks verifies the transaction before it shows the key; the support tool's `refund` reads the purchase's refunds and chargebacks, and without it stops with "the API key needs Adjustments: Read").
3. **End date (KD-195, round 1Z).** Paddle ends a key after 90 days unless you choose another date, and the date can't be changed later. When it ends, the webhook can't read the buyer's email and /thanks can't check the purchase: no buyer gets a key. For the live key: if the expiry field offers no end date, choose that; if not, one year from today, and put the date in your calendar with a reminder a week before (launch-day.md, **Paddle live** and **A week before the Paddle key's end date**).
4. Save and copy the key: `PADDLE_API_KEY` (sandbox keys start `pdl_sdbx_apikey_`, live `pdl_live_apikey_`). For the live key, put it in your password manager at once (launch-day.md, **Paddle live**): Vercel keeps it as Sensitive and never shows it again.

## 5. Vercel environment variables

The project must be on **Vercel Pro** before the first sale (KD-208, round 1Z): Hobby is for personal, non-commercial use and keeps logs for 1 hour.

vercel.com > kaleodock-site > **Settings > Environment Variables**. Add each as **Sensitive**. Vercel never shows a Sensitive value again: the five the support tool needs (DATABASE_URL, LICENSE_KEY_SECRET, PADDLE_API_KEY, LOOPS_API_KEY, LOOPS_LICENSE_EMAIL_ID) go into your password manager as you make them, and from there into your support file (docs/support.md, "Your support file").

| Name | What it is | Where it comes from | Production | Preview |
|---|---|---|---|---|
| `PADDLE_WEBHOOK_SECRET` | Checks that webhooks really come from Paddle | Paddle > Notifications > destination secret (step 4) | live destination's secret | sandbox destination's secret |
| `PADDLE_API_KEY` | Reads the buyer's email and verifies the transaction on /thanks; the support tool reads refunds with it | Paddle > API keys, Customers: Read, Transactions: Read and Adjustments: Read (step 4) | live key | sandbox key |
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
4. Paddle sandbox > Events > Notifications > the destination > **Logs**: `transaction.completed` answered **200**.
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
