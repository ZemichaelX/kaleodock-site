# Licensing plan: Paddle webhook, Ed25519 license keys, email

Status: plan only, not built. Written 2026-11-30 for the owner to review.

## Goal

When someone buys Kaleo Dock, they get a license key by email within a minute or two. The app can verify the key offline, and the key stops working after a refund or chargeback.

## Flow

1. The buyer clicks "Buy Kaleo Dock". Paddle.js opens the overlay checkout (built, see `src/lib/checkout.ts`).
2. Paddle takes payment and redirects to `/thanks` (built).
3. Paddle sends a `transaction.completed` webhook to `POST /api/paddle/webhook` (to build).
4. The route verifies the webhook signature, creates a license record, signs a license key with Ed25519 and emails it.
5. The app stores the key, verifies the signature offline with the embedded public key, and checks revocation with the license server now and then.
6. On a refund or chargeback, Paddle sends an `adjustment.*` webhook and the route marks the license revoked.

## Webhook route: `src/app/api/paddle/webhook/route.ts`

- **Runtime:** Node (`export const runtime = "nodejs"`), because it needs `node:crypto` for Ed25519 and the raw request body. Not the Edge runtime.
- **Raw body first:** read `await req.text()` before any JSON parsing. The signature covers the exact bytes.
- **Signature check:** verify the `Paddle-Signature` header (`ts=...;h1=...`). `h1` is an HMAC-SHA256, keyed with the destination's secret, of `` `${ts}:${rawBody}` ``. Compare with `crypto.timingSafeEqual`. Reject timestamps older than 5 minutes to stop replays. The official `@paddle/paddle-node-sdk` does this in `paddle.webhooks.unmarshal(rawBody, secret, signature)`; using it is the simplest option.
- **Events handled:**
  - `transaction.completed`: issue a license. Check that the transaction contains our `pri_...` price, so a future second product can't mint Kaleo Dock keys.
  - `adjustment.created` and `adjustment.updated`: when `action` is `refund` or `chargeback` and `status` is `approved`, revoke the license tied to `transaction_id`. Refunds start as `pending_approval`, so wait for `approved`.
  - Everything else: return 200 and ignore.
- **Idempotency:** Paddle can deliver the same event more than once. Store each `event_id` and skip repeats. Also enforce one license per `transaction_id` with a unique constraint, so a race can't create two keys.
- **Respond fast:** verify, write to the database, send the email, and return 200. If the email fails, still record the license and return 200. A retry job, or the "resend my key" page below, covers delivery. Return 5xx only when nothing was saved, so Paddle retries.
- **Logging:** log event id, type and license id. Never log keys, emails or full payloads.

## License key format

The key holds no personal data, so it's safe if it ends up in a screenshot or a support thread. The email address is linked to the license only in the database.

Payload, 26 bytes, big-endian:

| Bytes | Field | Notes |
| --- | --- | --- |
| 1 | format version | `1` |
| 1 | signing key id | lets us rotate keys; the app embeds every valid public key by id |
| 16 | license id | random (`crypto.randomBytes(16)`), primary key in the database |
| 4 | issued at | Unix seconds |
| 1 | product | `1` = Kaleo Dock |
| 1 | edition / flags | `0` = standard lifetime license; room for later editions |
| 2 | reserved | `0` |

Key = `KD1-` + base32 (Crockford, no padding) of `payload || Ed25519 signature` (26 + 64 = 90 bytes, 144 characters), split into groups of 6 with `-` so it's easier to read in support emails.

That's long to type, so nobody should have to. The email includes:
- a **"Activate Kaleo Dock"** button with a `kaleodock://activate?key=...` deep link, which the app registers as a URL handler on Windows, and
- the key in a monospace block with a copy button, as a fallback.

If short, typeable keys turn out to matter, the alternative is a random 20-character key that the app exchanges once, online, for the same signed token. That adds one required online step at activation, so it's not the first choice.

## Signing keys

- Generate an Ed25519 key pair once:
  `openssl genpkey -algorithm ed25519 -out kaleo-license.pem` and `openssl pkey -in kaleo-license.pem -pubout -out kaleo-license.pub`.
- **Private key:** Vercel environment variable `LICENSE_SIGNING_KEY` (PEM, marked Sensitive), in Production only. Use a separate sandbox key pair for Preview, so test keys can never activate a production build. Keep an offline backup of the production key: losing it means the app can't verify new keys, and leaking it means anyone can mint keys.
- **Public key:** embedded in the Windows app, indexed by key id. Rotating means shipping an app update with the new public key first, then switching the server to the new key id.
- **Signing:** `crypto.sign(null, payload, privateKey)` in Node signs with Ed25519 directly.
- **Verifying in the app:** the app needs an Ed25519 implementation (for example libsodium, or BouncyCastle in .NET). Windows CNG doesn't cover Ed25519 on every Windows 10 build, so ship a library.

## Database

The route needs somewhere to keep licenses, revocations and processed events. A small Postgres database is enough. Neon Postgres from the Vercel Marketplace is the simplest choice that plugs into Vercel env vars. Supabase or Turso would also work.

```sql
create table licenses (
  id              bytea primary key,          -- 16-byte license id from the key
  transaction_id  text not null unique,       -- Paddle txn_...
  customer_id     text,                       -- Paddle ctm_...
  email           text not null,
  key_id          smallint not null,
  issued_at       timestamptz not null default now(),
  revoked_at      timestamptz,
  revoke_reason   text,                       -- refund | chargeback | abuse
  emailed_at      timestamptz
);

create table paddle_events (
  event_id     text primary key,              -- evt_...
  type         text not null,
  received_at  timestamptz not null default now()
);
```

## License check: `GET /api/license/check`

This is the "license check" the privacy policy describes.

- The app sends only the license key and an anonymous device ID (owner decision, 2026-11-30). The server verifies the key's signature and reads the license id from it.
- The server replies with `{ status: "valid" | "revoked", checkedAt }`, signed with the same Ed25519 key, so a fake server can't answer "valid".
- The app checks at most once a day. If it's offline, it keeps working on the last good answer for a grace period, for example 30 days, so travel or bad Wi-Fi never locks anyone out.
- **Seat limit:** one key covers 3 PCs. The anonymous device ID is a random id created at install time, not a hardware fingerprint. The server counts distinct device IDs per license and refuses a fourth, with a way to free a seat (for example via the resend page). The privacy policy already says the check sends the key and an anonymous device ID.

## Email

- **Provider:** Resend. Put the API key in `EMAIL_API_KEY` (Sensitive).
- **Sender:** `licenses@kaleodock.com` (replies go to `hello@kaleodock.com`) once the domain is bought, with SPF, DKIM and DMARC records set up. Until then, test with the provider's sandbox sender.
- **Content (plain, matching the site):**
  - Subject: "Your Kaleo Dock license"
  - Body: thanks, the Activate button, the key with a copy button, the download link, "Press Alt + 1 to 5", and how refunds work, linking to `/refund`.
  - A plain-text version as well as HTML.
- **Resend my key page** (`/license`, later): enter your email; if a license exists, the key is re-sent to that address. Rate-limit it, and always show the same "If there's a license for that address, it's on its way" message, so the page can't be used to check who bought.

## Environment variables (server side, never `NEXT_PUBLIC_`)

| Name | Where it comes from |
| --- | --- |
| `PADDLE_WEBHOOK_SECRET` | Paddle > Developer tools > Notifications > your destination > secret key |
| `PADDLE_API_KEY` | Paddle > Developer tools > Authentication > API keys (only if the route needs to call the Paddle API, for example to look up a customer's email) |
| `LICENSE_SIGNING_KEY` | the Ed25519 private key (PEM) |
| `LICENSE_KEY_ID` | the key id byte for that key |
| `DATABASE_URL` | Neon (or chosen database) |
| `EMAIL_API_KEY` | Resend |

Use separate sandbox and live values: Preview deployments get sandbox values, Production gets live values.

## Setting it up in Paddle (sandbox first)

1. Developer tools > Notifications > New destination. URL: `https://<preview or production domain>/api/paddle/webhook`. Events: `transaction.completed`, `adjustment.created`, `adjustment.updated`. Copy the secret key into `PADDLE_WEBHOOK_SECRET`.
2. Use Paddle's webhook simulator (Developer tools > Simulations) to send test events before doing real sandbox purchases.
3. Make a sandbox purchase with Paddle's test card (4242 4242 4242 4242, any future expiry, CVC 100) and check that the email arrives.
4. Refund it in the sandbox dashboard and check that the license is revoked.

Vercel preview deployments may be protected by Vercel Authentication, which would block Paddle's webhook calls. Either test webhooks against a deployment that isn't protected, or add a protection bypass for the webhook path.

## Security checklist

- Verify the signature before reading the body as JSON; reject anything unsigned or stale.
- Only mint keys for the Kaleo Dock price id and for `completed` transactions.
- Unique constraints on `transaction_id` and `event_id`.
- The signing key lives only in Vercel env vars and an offline backup; never in the repo.
- No personal data in keys or logs.
- Rate-limit `/api/license/check` and the resend page.

## Decisions (answered 2026-11-30)

1. One license covers **3 PCs**. Enforce it with the anonymous device ID described under the license check (a random install id, not a hardware fingerprint).
2. A lifetime license includes **all future updates, major versions too**.
3. Email provider: **Resend**. Support address: **hello@kaleodock.com**.
4. The license check sends **only the license key and an anonymous device ID**. That means the app sends the key (not just the license id) to `/api/license/check`; the server derives the license id from it after checking the signature.
5. Records: Paddle keeps transaction records; we keep license records while the license is active.
6. **Free trial:** 7 days with every feature, handled inside the app from first install, then Buy or Activate. The webhook isn't involved: the trial needs no key, and activating with a bought key ends it.

Still open:
- Database (Neon suggested).
- Offline grace period for the license check (30 days suggested).
- Where the installer lives, for the email, `/thanks` and `NEXT_PUBLIC_DOWNLOAD_URL`.
- How the app stops a trial from restarting after a reinstall (for example a marker in the user profile). That's app-side, not part of this plan.

## Estimated build order

1. Key generation script and a `signLicense` / `verifyLicense` module with tests.
2. Database schema and the webhook route, tested with the Paddle simulator.
3. Email template and sending.
4. `/api/license/check` and the app-side verification.
5. Resend page.
