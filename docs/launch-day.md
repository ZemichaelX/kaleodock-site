# Launch day: the site, the owner's list

There are two lists, and together they are one path. This one leads. Three of its steps send you to the app's list (**Order the certificate**, **The app's keys** and **Build and publish the installer**), [docs/launch-day-app.md](https://github.com/ZemichaelX/kaleodock-app/blob/next/docs/launch-day-app.md) in the app's repo, and the app's list sends you back here, at **Set LAUNCH_AT**. Go from top to bottom.

Steps have names, not numbers, on both lists. If you get stuck, stop there and send the orchestrator chat the step's name and what you see. A picture of the screen is best.

Nothing here changes the live site until **Merge the launch PR**: the shop stays off while LAUNCHED is off.

## Before you start

### Open both lists

Click both, and keep both open in your browser until launch day:

- This list, the site's: https://github.com/ZemichaelX/kaleodock-site/blob/main/docs/launch-day.md
- The app's list: https://github.com/ZemichaelX/kaleodock-app/blob/next/docs/launch-day-app.md (on the app's `next` branch, where the app's work lands)

**You should see** both lists, each with its steps by name. If either says 404, stop and send that link to the orchestrator chat.

### What you need

- **A Windows PC.**
- **Node 20.6 or later**, the same one the app's list uses. If you don't have it: nodejs.org, the button that says LTS, then Next until it's done. To check, press the Windows key, type `cmd`, press Enter, and in the black window type `node --version`. It should answer `v20.6.0` or a higher number.
- **Your password manager.** If you have none, Bitwarden (bitwarden.com) is free; these lists call it your password manager from here on. Every secret in both lists goes in there, in an entry of its own, under the name the step gives, and nowhere else: never in a chat, a mail or a file in the repo. The one exception is your support file (docs/support.md, "Your support file"), a copy of five values on your own PC for the support tool.
- **The site's files on your PC**, for the support tool and the two mails for Loops. You don't need git:
  1. Open https://github.com/ZemichaelX/kaleodock-site, click the green Code button, then Download ZIP.
  2. Right-click the ZIP in your Downloads, Extract All, and extract it to `C:\kaleodock-site`. In both lists, **the site folder** means the folder inside it that holds `package.json`.
  3. **To open a command window in the site folder:** open it in File Explorer, click the address bar at the top, type `cmd`, and press Enter. A black window opens, already in that folder.
  4. In that window, once: `npm install`. It takes a minute or two and ends with a line about packages.

  When this list changes the support tool after launch, download the ZIP again in the same way.

## Weeks before

None of it changes the live site.

### Plans that a shop needs

(KD-196, KD-208)

- **Vercel Pro**, before the first sale: vercel.com, your team's Settings, Billing, Upgrade to Pro. The free Hobby plan is for personal, non-commercial use, and it keeps logs for 1 hour, so a key that failed last night can't be looked up the next morning.
- **Neon's paid Launch plan**, from launch day (it has no monthly minimum): vercel.com, the kaleodock-site project, Storage, kaleodock, Open in Neon, then Billing. On that page, set a spending alert. The free plan's compute hours can run out before the month ends once a few hundred PCs check their license each day, and then Neon stops the database until the next month: no keys, no activations.

### Paddle account and website approval

Paddle has to approve kaleodock.com before it sells there. These are two things, and the approval can take days, so start them first.

1. Sign in at vendors.paddle.com (the live dashboard, not the sandbox). Finish what Paddle asks for to verify the account: the business details, your identity and the payout account.
2. Then **My account, Settings, Website approval**: Add a new domain, `kaleodock.com`, then Submit for Approval. Paddle's help also calls this website verification. (The menu paths here are as Paddle's own developer docs give them, read on 24 December.)

**You should see** kaleodock.com marked Approved on that page, after a few days. Paddle mails you when it is.

### Order the certificate (the app's list)

In the app's list, **Order the certificate**, now: it takes one to two weeks. You can launch without it.

## Before launch day

Any day this week.

### The app's keys (the app's list)

In the app's list, any day, in this order: **Make the update key**, **Give the build its keys** and **Make the two client IDs**. Then back here.

### Paddle live

At vendors.paddle.com, once kaleodock.com is approved.

1. **Checkout, Checkout settings**, under Default payment link: `https://kaleodock.com`. Save. It must be on the approved domain.
2. **Catalog, Products**, Kaleo Dock: both prices are Active, Launch $6.99 (`pri_01m97qex2q8ksd43wfr8czesde`) and Regular $9.99 (`pri_01m97qhv2nnkcb9phvb6759wyw`).
3. **Events, Notifications, New destination**: type Webhook, URL `https://kaleodock.com/api/paddle/webhook`, and only these events: transaction.completed, adjustment.created and adjustment.updated. Save it, open it again (the three dots, Edit destination) and copy its secret key, which starts `pdl_ntfset_`. In your password manager: a new entry **Paddle webhook secret (live)**, with it as the password.
4. **New destination** again, type **Email**, to your own address, with adjustment.created (refunds and disputes) and api_key.expiring (Paddle's warning 7 days before an API key ends). That is how you hear of a dispute and of a key that is about to stop working.
5. **My account, Settings, Authentication, New API key.** Name `kaleodock-site`, and only these permissions: Customers: Read, Transactions: Read and Adjustments: Read. The site needs the first two; the support tool's `refund` needs Adjustments: Read (KD-188).

   **Its end date** (KD-195): Paddle ends a key after 90 days unless you choose another date, and the date can't be changed later. If the expiry field offers no end date, choose that. If it doesn't, choose one year from today, write the date here: ____, and put it in your calendar now, with a reminder a week before. When a key ends, no buyer gets a key until a new one is in Vercel.

   Copy the key (it starts `pdl_live_apikey_`) at once: Paddle shows it in full only this once. In your password manager: a new entry **Paddle API key (live)**, the key as the password, and its end date in the notes.

### Make the production secrets

Two secrets that only you make, on your own PC. Open a command window (Windows key, `cmd`, Enter; any folder will do).

1. **The license key secret.** Type this and press Enter:

   ```
   node -e "console.log(require('crypto').randomBytes(32).toString('base64'))"
   ```

   It prints one line of letters and numbers. In your password manager: a new entry **Kaleo license key secret (production)**, with that line as the password. **It must never change after launch**: every buyer's key comes from it. If it's lost, `find` can't show a key's end and `resend` can't send a key.
2. **The signing pair.** Type this and press Enter:

   ```
   node -e "const k=require('crypto').generateKeyPairSync('ed25519');console.log('PRIVATE (Vercel, secret):',k.privateKey.export({type:'pkcs8',format:'der'}).toString('base64'));console.log('PUBLIC (the app):',k.publicKey.export({type:'spki',format:'der'}).toString('base64'))"
   ```

   It prints two lines. In your password manager: a new entry **Kaleo license signing key (production)**, with the text after `PRIVATE (Vercel, secret):` as the password. The `PUBLIC (the app):` line needn't be kept: the app's list takes the public half from the site itself, after **Redeploy, then check the public key**.
3. To copy from the black window: select the text with the mouse, then press Enter (or right-click). Close the window when both are saved, and look in your password manager that both entries are there.

### support@kaleodock.com must receive mail

The app, the license email and the site all give this address. From an outside address (your own Gmail, for example), send it a test, and see it arrive.

### Loops

The license email goes out through Loops (app.loops.so).

1. **The sending domain.** Loops, Settings, Domain: the sending domain is `mail.kaleodock.com`. Click View records. Loops lists a few records (types TXT, CNAME and MX), each with a copy button. Add each one, one by one, where kaleodock.com's DNS is kept: if you bought the domain in Vercel, vercel.com, Domains, kaleodock.com, DNS Records; otherwise at the company you bought it from. Use the type Loops shows (TXT, CNAME or MX), not the record's title (SPF, DKIM). Back in Loops, click Verify records. It can take a few hours before they all show as verified.
2. **The API key.** Loops, Settings, API, Generate key. In your password manager: a new entry **Loops API key**, with it as the password.
3. **The license email.** In the site folder, open `emails\loops\license-key`. Next to `index.mjml`, make an empty folder named `img`, and put any small file in it (an empty text file will do: Windows may refuse to zip an empty folder). Select `index.mjml` and `img` (not the folder around them), right-click, Send to, Compressed (zipped) folder. Then in Loops: Transactional, New. Name: `License key`. From: `Kaleo Dock <support@mail.kaleodock.com>`. Reply-to: `support@kaleodock.com`. Subject: `Your Kaleo Dock license key`. Preview text: `Your key, the download, and how to activate it.` In the editor panel choose Code styling, pick that ZIP, and Upload.
4. **Publish** it: Loops sends only a published email. On the Publish page, Show payload lists `licenseKey` and `downloadUrl`. The page also shows its transactional ID: put it in the notes of your **Loops API key** entry.

### Vercel values

At vercel.com, the kaleodock-site project, Settings, Environment Variables. For each line below: Add New, the name as Key, the value from your password manager, **only Production** ticked, **Sensitive** on, Save. Vercel never shows a Sensitive value again: that is why each one is in your password manager first.

| Key | Value |
|---|---|
| `PADDLE_WEBHOOK_SECRET` | Your entry **Paddle webhook secret (live)** |
| `PADDLE_API_KEY` | Your entry **Paddle API key (live)** |
| `LICENSE_KEY_SECRET` | Your entry **Kaleo license key secret (production)** |
| `LICENSE_SIGNING_KEY` | Your entry **Kaleo license signing key (production)**, the password (the PRIVATE text) |
| `LOOPS_API_KEY` | Your entry **Loops API key** |
| `LOOPS_LICENSE_EMAIL_ID` | The transactional ID in that entry's notes |
| `NEXT_PUBLIC_DOWNLOAD_URL` | `https://github.com/ZemichaelX/kaleodock-releases/releases/latest/download/KaleoDock-Setup.exe` (not secret; it answers once **Build and publish the installer** is done) |

`DATABASE_URL` is there already: the Neon connection adds it. Look that it is.

Then make your support file (docs/support.md, "Your support file") from the same entries, while you have them open.

### Redeploy, then check the public key

Vercel uses new values only after a deploy.

1. vercel.com, the kaleodock-site project, Deployments. On the newest one marked Production: the three dots, Redeploy, Redeploy.
2. When it says Ready, open https://kaleodock.com/api/license/public-key.

**You should see** `"env":"live"` and a `"publicKey"`.

**If not:** a 503 means `LICENSE_SIGNING_KEY` is missing or wrong. Put it right in Vercel and redeploy again. Don't build the installer before this answers.

### Upload the wallpaper pack

The app downloads its wallpapers from a release of their own.

1. **The files:** only the pack's `.jpg` files and `wallpapers-small.zip`, 147 files, about 274 MB, under the exact names in the app's [scripts/release/wallpapers/manifest.json](https://github.com/ZemichaelX/kaleodock-app/blob/next/scripts/release/wallpapers/manifest.json). Leave out the `.avif` files (not used) and every file whose name starts with `classics-` (that set was taken out on 24 December). The zip is the new one, 935,163 bytes, which the orchestrator made. The pictures are in neither repo: if you're not sure which folder holds them, ask the orchestrator chat before this step.
2. Open https://github.com/ZemichaelX/kaleodock-releases/releases/new. (If GitHub says the repository is empty, add a README first: on the repository's page, Add a README, Commit changes.) Choose a tag, type `wallpapers-v1`, Create new tag. Title: anything, for example `Wallpapers 1`.
3. Drag all the pack's files into the box that says "Attach binaries", and wait until every one has finished.
4. **Untick "Set as the latest release"** (the installer's release must be the latest one), and click Publish release.

**You should see** the release `wallpapers-v1` without a Latest label, with every file under Assets. The app's release build checks each file's size and SHA-256, and names any that is missing or different.

### Build and publish the installer

Now the app's list: [docs/launch-day-app.md](https://github.com/ZemichaelX/kaleodock-app/blob/next/docs/launch-day-app.md), from **Add the license key** to the end of **Check the download and the update**. It needs **Redeploy, then check the public key** and **Upload the wallpaper pack** done, so the app gets the live public key. Its last step, **Check the download and the update**, checks the download, and then it sends you back here.

## On launch day

### Set LAUNCH_AT

The launch moment. It starts the 14 days of $6.99, and the build reads it, so set it before **Merge the launch PR**.

1. Write the moment with your own time zone. For 18:00 in Nairobi on 12 January 2027: `2027-01-12T18:00:00+03:00`.
2. Check it, in a command window in the site folder:

   ```
   node scripts/price-switch/launch-at.mjs 2027-01-12T18:00:00+03:00
   ```

   **You should see** "Accepted", then the moment in UTC and in Nairobi time: "Tuesday, 12 January 2027, 15:00 UTC, which is 18:00 in Nairobi". If it's not the moment you mean, write it again.
3. In Vercel, Settings, Environment Variables, Add New: Key `LAUNCH_AT`, that value, only Production, Save. It isn't secret.

The build refuses a value that isn't in that form, that lies before 25 December 2026 (last year's date would show $9.99 from the first second, KD-268), or more than 60 days ahead (a wrong year would keep $6.99 for a year, KD-209). Every build prints the moment it took, in UTC and in Nairobi time: Deployments, the deploy, Build Logs, the line that starts `LAUNCH_AT:`.

### Merge the launch PR

1. In the orchestrator chat, write: "Make the launch PR." The Site Builder makes it. It holds:
   - LAUNCHED on.
   - The changelog's first release dated (today it reads "Launch day").
   - If you want it, Terms and Privacy dated the launch day: they stop being drafts with LAUNCHED (today they say 24 December). Say so in the same message.
2. When the chat says it is ready, with its checks green, say **merge** there.

The production build stops and names any value from **Vercel values** that is missing, and a wrong LAUNCH_AT, so a half-set launch can't go live. Then put the value right in Vercel and redeploy (as in **Redeploy, then check the public key**): a merge doesn't run again by itself.

### When the deploy is Ready

vercel.com, Deployments: the newest Production one says Ready. Then:

- kaleodock.com shows Download free and Buy, $6.99.
- /download starts the installer.
- Buy opens the Paddle checkout at $6.99.

### The test purchase

**A must, not an option.** It is the only check that the webhook secret, the Paddle key and Loops work together. Buy once with your own card, then:

- Paddle, Events, Notifications, the webhook destination, its log: it shows 200 for the purchase. A 401 means `PADDLE_WEBHOOK_SECRET` isn't that destination's secret.
- /thanks shows the key, and the email with the key arrives.
- The key activates Kaleo Dock on your PC (right-click the dock's empty glass, Enter license key).
- `unsent` in the support tool (docs/support.md) lists nothing.

Then refund it in Paddle (KD-207): Transactions, the purchase, Refund, the full amount. Right after the first sale Paddle may hold the refund for its own approval, because it is about as large as the balance: until Paddle approves it, the key stays on, which is correct. `refund` in the support tool then says the refund is made and waiting for Paddle; look again the next day. Once the refund goes through, Kaleo Dock on your own PC turns off at its next license check,, as any refunded key does.

### If the launch goes wrong

vercel.com, Deployments, the last good Production deploy, the three dots, Instant Rollback. The site is back at once (KD-209). Until you promote a deploy by hand again, later merges don't go live by themselves, so after the fix: the new deploy, the three dots, Promote.

## Later

### Day 14

LAUNCH_AT plus 14 days: nothing to do; $9.99 takes over by itself. If you want shared-link previews to say $9.99 at once (otherwise within 30 minutes), redeploy production at that moment.

### A week before the Paddle key's end date

If **Paddle live** gave the key an end date: make a new key with the same three permissions, put it in your password manager (the entry **Paddle API key (live)**, the new date in its notes), in Vercel Production (`PADDLE_API_KEY`, as in **Vercel values**) and in your support file, redeploy, and only then let the old one end.

## Open for you to decide

- **Privacy's launch-email lines** (/privacy, Emails) still read as before launch ("apart from the launch email below if you asked for it", "to tell you when Kaleo Dock is out"). Suggested wording, for the launch PR or the day after the launch email goes out:
  - First paragraph: "We email you your license key and reply when you write to us. We don't send marketing emails. The one exception was the launch email, for people who asked for it before launch. License emails are sent through Loops, which processes your email address only to deliver them."
  - Second paragraph: "If you signed up for the launch email, your address stays in Loops until we've sent it, then we delete that list. Every one of those emails has an unsubscribe link, and you can ask us to delete your address at any time."
  - The second one promises to delete the list after sending. Use it only if that's what you'll do; if you keep the list for later news, say that instead, in your words.
  - It's a change to the Privacy text, so its date (TERMS_PRIVACY_UPDATED) moves to the day it goes live.
- **The rehearsal preview** has its own Neon branch (`preview/claude/launch-rehearsal-1798059121`), one of the free plan's 10. Delete it when you're done with the preview. The Neon cleanup workflow can do it by hand (Actions > Neon preview cleanup > Run workflow, with that branch name).

## Background: the rehearsal of 23 December

### What was rehearsed

- A production build with LAUNCHED on and nothing set stops and names all nine missing values (NEXT_PUBLIC_DOWNLOAD_URL, DATABASE_URL, PADDLE_WEBHOOK_SECRET, PADDLE_API_KEY, LICENSE_KEY_SECRET, LICENSE_SIGNING_KEY, LOOPS_API_KEY, LOOPS_LICENSE_EMAIL_ID, LAUNCH_AT).
- With them set: every page at 1440x900 and 390x844 (home, widgets, wallpapers, the 8 guides, changelog, roadmap, terms, privacy, refund, /download, /thanks, the 404). Every page has Download free (to /download) and Buy, $6.99. On phones Buy is in the menu sheet. No launch-email form or pre-launch line is left. The legal pages are no longer drafts and are in the sitemap. No sideways scroll at 390, and no console errors.
- /thanks without a purchase: "Looking for your download?", the two ways in and the support line. With a purchase: the download starts, "Getting your key", then "Your key is on its way by email" if the key can't be read within 30 s.
- The price after day 14: an open page turns from $6.99 to $9.99 at the moment, without a reload. Pages loaded after it say $9.99, and the checkout gets the regular price ID. Their description and share image keep $6.99 until the page regenerates (at most 30 minutes, see **Day 14**).
- The license email has two links: the installer (NEXT_PUBLIC_DOWNLOAD_URL) and support@kaleodock.com.
- A real GitHub release asset downloads through /download's hidden frame (tested with a public release). Ours isn't published yet: the URL answers 404.

### What was broken, and is fixed (without LAUNCHED)

1. **Paddle not answering**: every Buy button stayed busy forever, with no message, on every page. A checkout that hasn't opened after 12 s now counts as "didn't load" and says so. A later click tries again.
2. **Paddle failing on any page but the home page**: the visitor was sent to /#pricing, where the same button fails again and the note was gone. They now stay where they are, and a notice at the bottom of the page says "Checkout didn't load. Check your connection or ad blocker, then try again." It has a Close button. On the home page, Pricing still shows its own note.
3. **GitHub Releases not answering**: /download and /thanks said "is downloading" while nothing came. /api/installer now checks the file, once a minute at most. If it doesn't answer, a line under Download again says so and gives the support address.
4. **Neon not answering**: a database that accepts and never replies held every request (the app's daily license check, /thanks's key, the webhook) for over 70 s, until the function's own limit. Now a connection gets 5 s and a query 8 s. The license routes and /thanks's key answer 503 in about 5 s (the app keeps its token), the webhook answers 500 (Paddle retries it later), and /thanks's polls each get 10 s. The calls out to Paddle and Loops (the webhook's lookups, the license email, the widget request) each get 8 s.

They don't depend on LAUNCHED. The rehearsal itself (LAUNCHED on) stays on its own branch and is never merged.
