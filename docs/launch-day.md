# Launch day: the rehearsal, and the owner's list

Rehearsed on 23 December 2026, on the branch `claude/launch-rehearsal-1798059121` (LAUNCHED on, never merged), from 729cd5e (PR #40's head). No real purchase, no card data, no live keys: the production-shaped build used throwaway values for every secret.

## What was rehearsed

- A production build with LAUNCHED on and nothing set stops and names all nine missing values (NEXT_PUBLIC_DOWNLOAD_URL, DATABASE_URL, PADDLE_WEBHOOK_SECRET, PADDLE_API_KEY, LICENSE_KEY_SECRET, LICENSE_SIGNING_KEY, LOOPS_API_KEY, LOOPS_LICENSE_EMAIL_ID, LAUNCH_AT).
- With them set: every page at 1440x900 and 390x844 (home, widgets, wallpapers, the 8 guides, changelog, roadmap, terms, privacy, refund, /download, /thanks, the 404). Every page has Download free (to /download) and Buy, $6.99. On phones Buy is in the menu sheet. No launch-email form or pre-launch line is left. The legal pages are no longer drafts and are in the sitemap. No sideways scroll at 390, and no console errors.
- /thanks without a purchase: "Looking for your download?", the two ways in and the support line. With a purchase: the download starts, "Getting your key", then "Your key is on its way by email" if the key can't be read within 30 s.
- The price after day 14: an open page turns from $6.99 to $9.99 at the moment, without a reload. Pages loaded after it say $9.99, and the checkout gets the regular price ID. Their description and share image keep $6.99 until the page regenerates (at most 30 minutes, see step 15).
- The license email has two links: the installer (NEXT_PUBLIC_DOWNLOAD_URL) and support@kaleodock.com.
- A real GitHub release asset downloads through /download's hidden frame (tested with a public release). Ours isn't published yet: the URL answers 404.

## What was broken, and is fixed (this PR, without LAUNCHED)

1. **Paddle not answering**: every Buy button stayed busy forever, with no message, on every page. A checkout that hasn't opened after 12 s now counts as "didn't load" and says so. A later click tries again.
2. **Paddle failing on any page but the home page**: the visitor was sent to /#pricing, where the same button fails again and the note was gone. They now stay where they are, and a notice at the bottom of the page says "Checkout didn't load. Check your connection or ad blocker, then try again." It has a Close button. On the home page, Pricing still shows its own note.
3. **GitHub Releases not answering**: /download and /thanks said "is downloading" while nothing came. /api/installer now checks the file, once a minute at most. If it doesn't answer, a line under Download again says so and gives the support address.
4. **Neon not answering**: a database that accepts and never replies held every request (the app's daily license check, /thanks's key, the webhook) for over 70 s, until the function's own limit. Now a connection gets 5 s and a query 8 s. The license routes and /thanks's key answer 503 in about 5 s (the app keeps its token), the webhook answers 500 (Paddle retries it later), and /thanks's polls each get 10 s. The calls out to Paddle and Loops (the webhook's lookups, the license email, the widget request) each get 8 s.

They don't depend on LAUNCHED. The rehearsal itself (LAUNCHED on) stays on its own branch and is never merged.

## Previews until #40 is merged

Vercel has made no preview for #41, #42 or the rehearsal branch since 23:12 UTC on 23 December; the truth-check branch at 23:07 was the last that deployed. The likely cause is Neon: every preview gets its own database branch, and the free plan holds 10. #40, the seven older PRs inside it (#32 to #39) and the truth-check branch hold them all. Not confirmed: Vercel's build log needs a sign-in this session doesn't have (`npx vercel inspect dpl_5S9gQzxAs1dhnY6DH1ZRaZYbip7U --logs` shows it).

The order, so no Neon branch is deleted by hand:

1. Merge #40 (all of #32 to #39 is inside it).
2. Close #32 to #39. The Neon cleanup workflow frees their branches on each close.
3. #41 then gets its preview from its next push (or Redeploy in Vercel). Until then its pictures come from a local build (PR text).

## The owner's list, in order

Round 1Z (KD-197): the order matters. The installer carries the public half of the signing pair, so the pair, the Vercel values and a redeploy come first, and the installer is built only once `/api/license/public-key` answers with the live key.

Weeks before (none of it changes the live site while LAUNCHED is off):

1. **Plans that a shop needs** (KD-196, KD-208):
   - **Vercel Pro**, before the first sale. The free Hobby plan is for personal, non-commercial use, and it keeps logs for 1 hour, so a key that failed last night can't be looked up the next morning.
   - **Neon's paid Launch plan**, from launch day (it has no monthly minimum). In Neon's billing settings, set a spending alert. The free plan's compute hours can run out before the month ends once a few hundred PCs check their license each day, and then Neon suspends the database until the next month: no keys, no activations.
2. **Paddle account and website approval.** In Paddle, verify the account, then ask for Website approval of kaleodock.com (Paddle's help calls it domain verification). These are two steps, and the approval can take days, so start it first.

Before launch day (any day this week):

3. **Paddle live** (vendors.paddle.com), once kaleodock.com is approved:
   - The default payment link set to https://kaleodock.com.
   - The two prices are active: Launch $6.99 (pri_01m97qex2q8ksd43wfr8czesde) and Regular $9.99 (pri_01m97qhv2nnkcb9phvb6759wyw).
   - A notification destination https://kaleodock.com/api/paddle/webhook, with only transaction.completed, adjustment.created and adjustment.updated. Copy its secret into your support file's notes (you need it in Vercel in step 7).
   - A second destination of the type **Email**, to your own address, with adjustment.created (refunds and disputes) and api_key.expiring (the warning Paddle sends 7 days before an API key ends). It tells you about a dispute and about a key that is about to stop working.
   - An API key with only Customers: Read, Transactions: Read and Adjustments: Read. The site needs the first two; the support tool's `refund` needs Adjustments: Read (KD-188). **Its end date** (KD-195): Paddle ends a key after 90 days unless you choose another date, and the date can't be changed later. If the expiry field offers no end date, choose that. If it doesn't, choose one year from today, write the date here: ____, and put it in your calendar now, with a reminder a week before. When a key ends, no buyer gets a key until a new one is in Vercel. Paste the key into your support file now (docs/support.md, "Once"): Paddle shows it in full only once, and Vercel never shows a Sensitive value again.
4. **Make the production secrets** on your own computer (docs/claude/checkout-setup.md, step 2):
   - LICENSE_KEY_SECRET. Keep a copy in your support file (docs/support.md, "Once"); it can never change after launch.
   - The production signing pair. Its public half goes into the installer in step 10, not before step 8 is done.
5. **support@kaleodock.com must receive mail.** The app, the license email and the site all give this address: send it a test from an outside account and see it arrive.
6. **Loops**: the production API key, the "License key" transactional email published, and the sender domain mail.kaleodock.com verified. How the coded mail gets into Loops: see docs/claude/checkout-setup.md, step 3 (KD-203). Paste the API key and the email's ID into your support file as you make them.
7. **Vercel, Production** (Settings > Environment Variables, each Sensitive). Vercel never shows a Sensitive value again, so your support file must already hold its five values (docs/support.md, "Once"):
   - PADDLE_WEBHOOK_SECRET and PADDLE_API_KEY (live).
   - LICENSE_KEY_SECRET and LICENSE_SIGNING_KEY.
   - LOOPS_API_KEY and LOOPS_LICENSE_EMAIL_ID.
   - NEXT_PUBLIC_DOWNLOAD_URL = https://github.com/ZemichaelX/kaleodock-releases/releases/latest/download/KaleoDock-Setup.exe (it answers once step 10 is done).
   - Check DATABASE_URL is there (the Neon integration adds it).
8. **Redeploy, then check the public key.** Vercel uses new values only after a deploy: Deployments, the latest production one, the three dots, Redeploy. When it's Ready, https://kaleodock.com/api/license/public-key must answer with `"env":"live"` and a `publicKey`. A 503 there means LICENSE_SIGNING_KEY is missing or wrong: fix it and redeploy again. Don't build the installer before this answers.
9. **Upload the wallpaper pack.** In ZemichaelX/kaleodock-releases, make a release of its own with the tag `wallpapers-v1`, not marked Latest (the installer's release must stay the Latest one), and upload the pack's files under the names in the app's `scripts/release/wallpapers/` lists, with `wallpapers-small.zip`. The app's release build checks each file's size and SHA-256 and fails until they're all there; without the pack, Scenes have no Library and can only use a folder of the user's own (see the app's docs/wallpapers.md).
10. **Build and publish the installer**, as the app's own list says: **docs/launch-day-app.md** in the app repo (KD-212: the release environment and its values, the update signing key, the version that must equal the tag, and the update files, `latest.json` and the installer with its version in the name; without them buyers never get an update). The app's PR 254 must have landed first: its release build stops without a public key and compares it with the one step 8 checked (it goes on when the site doesn't answer, so step 8 must answer first). Then publish it in ZemichaelX/kaleodock-releases (it must be public) as a release marked Latest, not a pre-release, with the file named exactly `KaleoDock-Setup.exe`. This must then download in a private window: https://github.com/ZemichaelX/kaleodock-releases/releases/latest/download/KaleoDock-Setup.exe (today: 404).

On launch day:

11. **Set LAUNCH_AT** in Vercel Production to the launch moment, in ISO 8601 with its zone, e.g. `2027-01-12T15:00:00Z`. The build reads it, so set it before step 12. It starts the 14 days of $6.99. The build refuses a value that isn't in that form or that lies more than 60 days ahead (KD-209: a wrong year would keep $6.99 for a year).
12. **Merge the launch PR.** It holds three things:
   - LAUNCHED true.
   - The changelog's first release dated (today it reads "Launch day").
   - If you want it, Terms and Privacy dated the launch day: they stop being drafts with LAUNCHED (today they say 24 December).

   The production build stops and names any value from step 7 that is missing, and a wrong LAUNCH_AT, so a half-set launch can't go live. Then set the value in Vercel and press Redeploy (Deployments, the latest, the three dots, Redeploy): a merge doesn't run again by itself.
13. **When the deploy is Ready**, check:
   - kaleodock.com shows Download free and Buy, $6.99.
   - /download starts the installer.
   - Buy opens the Paddle checkout at $6.99.
14. **The test purchase: a must, not an option.** It is the only check that the webhook secret, the Paddle key and Loops work together. Buy once with your own card, then:
   - Paddle's Notifications log shows 200 for it (a 401 means PADDLE_WEBHOOK_SECRET isn't that destination's secret).
   - /thanks shows the key, and the email with the key arrives.
   - The key activates Kaleo Dock on your PC.
   - `unsent` in the support tool (docs/support.md) lists nothing.

   Then refund it in Paddle (KD-207). Right after the first sale Paddle may hold the refund for its own approval, because it is about as large as the balance: until Paddle approves it, the key stays on, which is correct. `refund` in the support tool then says the refund is made and waiting for Paddle; check again the next day.

If the launch goes wrong (KD-209): in Vercel, Deployments, the last good production deploy, the three dots, Instant Rollback. The site is back at once. Until you promote a deploy by hand again, later merges don't go live by themselves, so after the fix: the new deploy, the three dots, Promote.

Later:

15. **Day 14** (LAUNCH_AT plus 14 days): nothing to do; $9.99 takes over by itself. Optionally redeploy production at that moment so shared-link previews say $9.99 at once (otherwise within 30 minutes).
16. **A week before the Paddle key's end date** (step 3, if it has one): make a new key with the same three permissions, put it in Vercel Production and in your support file, redeploy, and only then let the old one end.

Open for you to decide:

- **Privacy's launch-email lines** (/privacy, Emails) still read as before launch ("apart from the launch email below if you asked for it", "to tell you when Kaleo Dock is out"). Suggested wording, for the launch PR or the day after the launch email goes out:
  - First paragraph: "We email you your license key and reply when you write to us. We don't send marketing emails. The one exception was the launch email, for people who asked for it before launch. License emails are sent through Loops, which processes your email address only to deliver them."
  - Second paragraph: "If you signed up for the launch email, your address stays in Loops until we've sent it, then we delete that list. Every one of those emails has an unsubscribe link, and you can ask us to delete your address at any time."
  - The second one promises to delete the list after sending. Use it only if that's what you'll do; if you keep the list for later news, say that instead, in your words.
  - It's a change to the Privacy text, so its date (TERMS_PRIVACY_UPDATED) moves to the day it goes live.
- **The rehearsal preview** has its own Neon branch (`preview/claude/launch-rehearsal-1798059121`), one of the free plan's 10. Delete it when you're done with the preview. The Neon cleanup workflow can do it by hand (Actions > Neon preview cleanup > Run workflow, with that branch name).
