# Launch day: the rehearsal, and the owner's list

Rehearsed on 23 December 2026, on the branch `claude/launch-rehearsal-1798059121` (LAUNCHED on, never merged), from 729cd5e (PR #40's head). No real purchase, no card data, no live keys: the production-shaped build used throwaway values for every secret.

## What was rehearsed

- A production build with LAUNCHED on and nothing set stops and names all nine missing values (NEXT_PUBLIC_DOWNLOAD_URL, DATABASE_URL, PADDLE_WEBHOOK_SECRET, PADDLE_API_KEY, LICENSE_KEY_SECRET, LICENSE_SIGNING_KEY, LOOPS_API_KEY, LOOPS_LICENSE_EMAIL_ID, LAUNCH_AT).
- With them set: every page at 1440x900 and 390x844 (home, widgets, wallpapers, the 8 guides, changelog, roadmap, terms, privacy, refund, /download, /thanks, the 404). Every page has Download free (to /download) and Buy, $6.99. On phones Buy is in the menu sheet. No launch-email form or pre-launch line is left. The legal pages are no longer drafts and are in the sitemap. No sideways scroll at 390, and no console errors.
- /thanks without a purchase: "Looking for your download?", the two ways in and the support line. With a purchase: the download starts, "Getting your key", then "Your key is on its way by email" if the key can't be read within 30 s.
- The price after day 14: an open page turns from $6.99 to $9.99 at the moment, without a reload. Pages loaded after it say $9.99, and the checkout gets the regular price ID. Their description and share image keep $6.99 until the page regenerates (at most 30 minutes, see step 11).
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

Before launch day (any day this week; none of it changes the live site while LAUNCHED is off):

1. **Upload the wallpaper pack, before building the installer.** In ZemichaelX/kaleodock-releases, make a release of its own with the tag `wallpapers-v1`, not marked Latest (the installer's release must stay the Latest one), and upload the pack's files under the names in the app's `scripts/release/wallpapers/` lists, with `wallpapers-small.zip`. The app's release build checks each file's size and SHA-256 and fails until they're all there; without the pack, Scenes have no Library and can only use a folder of the user's own (see the app's docs/wallpapers.md).
2. **Publish the installer.** In ZemichaelX/kaleodock-releases (it must be public), publish a release marked Latest, not a pre-release, with the file named exactly `KaleoDock-Setup.exe`. Then this must download in a private window: https://github.com/ZemichaelX/kaleodock-releases/releases/latest/download/KaleoDock-Setup.exe (today: 404).
3. **Paddle live** (vendors.paddle.com):
   - kaleodock.com approved for checkout, and the default payment link set to https://kaleodock.com.
   - The two prices are active: Launch $6.99 (pri_01m97qex2q8ksd43wfr8czesde) and Regular $9.99 (pri_01m97qhv2nnkcb9phvb6759wyw).
   - A notification destination https://kaleodock.com/api/paddle/webhook, with only transaction.completed, adjustment.created and adjustment.updated. Copy its secret.
   - An API key with only Customers: Read and Transactions: Read.
4. **Make the production secrets** on your own computer (docs/claude/checkout-setup.md, step 2):
   - LICENSE_KEY_SECRET. Keep a copy; it can never change after launch.
   - The production signing pair. The public half goes into the app build (KALEO_LICENSE_PUBLIC_KEY) before the app ships.
5. **support@kaleodock.com must receive mail.** The app, the license email and the site all give this address: send it a test from an outside account and see it arrive.
6. **Loops**: the production API key, the "License key" transactional email published (emails/license-key.html), and the sender domain mail.kaleodock.com verified.
7. **Vercel, Production** (Settings > Environment Variables, each Sensitive):
   - PADDLE_WEBHOOK_SECRET and PADDLE_API_KEY (live).
   - LICENSE_KEY_SECRET and LICENSE_SIGNING_KEY.
   - LOOPS_API_KEY and LOOPS_LICENSE_EMAIL_ID.
   - NEXT_PUBLIC_DOWNLOAD_URL = the URL in step 2.
   - Check DATABASE_URL is there (the Neon integration adds it).

On launch day:

8. **Set LAUNCH_AT** in Vercel Production to the launch moment, in UTC with its zone, e.g. `2027-01-12T15:00:00Z`. The build reads it, so set it before step 9. It starts the 14 days of $6.99.
9. **Merge the launch PR.** It holds three things:
   - LAUNCHED true.
   - The changelog's first release dated (today it reads "Launch day").
   - If you want it, Terms and Privacy dated the launch day: they stop being drafts with LAUNCHED (today they say 24 December).

   The production build stops and names anything from steps 6 and 7 that is missing, so a half-set launch can't go live.
10. **When the deploy is Ready**, check:
   - kaleodock.com shows Download free and Buy, $6.99.
   - /download starts the installer.
   - Buy opens the Paddle checkout at $6.99.

   If you make a real purchase to check, refund it in Paddle afterwards. Paddle's Notifications log should show 200 for it, the email should arrive with the key, and the refund should turn the key off.

Later:

11. **Day 14** (LAUNCH_AT plus 14 days): nothing to do; $9.99 takes over by itself. Optionally redeploy production at that moment so shared-link previews say $9.99 at once (otherwise within 30 minutes).

Open for you to decide:

- **Privacy's launch-email lines** (/privacy, Emails) still read as before launch ("apart from the launch email below if you asked for it", "to tell you when Kaleo Dock is out"). Suggested wording, for the launch PR or the day after the launch email goes out:
  - First paragraph: "We email you your license key and reply when you write to us. We don't send marketing emails. The one exception was the launch email, for people who asked for it before launch. License emails are sent through Loops, which processes your email address only to deliver them."
  - Second paragraph: "If you signed up for the launch email, your address stays in Loops until we've sent it, then we delete that list. Every one of those emails has an unsubscribe link, and you can ask us to delete your address at any time."
  - The second one promises to delete the list after sending. Use it only if that's what you'll do; if you keep the list for later news, say that instead, in your words.
  - It's a change to the Privacy text, so its date (TERMS_PRIVACY_UPDATED) moves to the day it goes live.
- **The rehearsal preview** has its own Neon branch (`preview/claude/launch-rehearsal-1798059121`), one of the free plan's 10. Delete it when you're done with the preview. The Neon cleanup workflow can do it by hand (Actions > Neon preview cleanup > Run workflow, with that branch name).
