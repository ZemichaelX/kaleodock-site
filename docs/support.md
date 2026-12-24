# Support: the ten mails you'll get, and what to do

Beside [launch-day.md](launch-day.md). Each mail has a short answer you can send as it is, and the step you take. The answers only promise what the app and the site do today.

## The license script

For anything about a key, use `scripts/support/license.mjs` on your own PC, never SQL by hand. It goes through the same functions the site uses.

**Once:** make a file outside the repo, for example `C:\Users\you\kd-support.env`, with these lines. Take the values from Vercel (Project, Settings, Environment Variables, Production). The file never goes in the repo or in a mail.

```
DATABASE_URL=...
LICENSE_KEY_SECRET=...
PADDLE_API_KEY=...
LOOPS_API_KEY=...
LOOPS_LICENSE_EMAIL_ID=...
```

**Then, from the repo folder:**

```
node --env-file=C:\Users\you\kd-support.env scripts/support/license.mjs --live find buyer@example.com
```

| Command | What it does |
|---|---|
| `find <email or txn_...>` | Only reads. Shows the purchase, the last 4 characters of the key, whether it's active, refunded or taken back by a chargeback, whether Loops confirmed the key email, and each PC with when it was activated and last seen. |
| `release <email or txn_...> <PC number> --reason "..."` | Frees one PC's spot. Unlike Release this PC in the app, a PC you release stays off: it doesn't take its spot back by itself, only when its owner types the key in again. |
| `resend <email or txn_...> --reason "..."` | Sends the key email again, to the address of the purchase. |
| `refund <email or txn_...> --reason "..."` | Asks Paddle, and sets the license as Paddle's refunds and chargebacks say: refunded for a full refund or a chargeback, working again for a chargeback Paddle won back. A refund is never undone. |
| `unsent` | Only reads. Lists every purchase older than 10 minutes whose key email Loops hasn't confirmed. Run it once a day in launch week. |

- Every change shows what it will do and asks once: type `yes`. Then it writes a line to the `support_log` table with the time and your reason.
- `--live` is the real shop, `--sandbox` Paddle's test shop. You always say which.
- If one email has two purchases, use the transaction ID (`txn_...`, in Paddle or in `find`).
- PCs have no names: the app sends only an anonymous ID. Tell them apart by when they were activated and last seen. A PC that's gone stopped checking in when it went.

## 1. "My key didn't arrive"

**Answer:**
> Sorry about that. I've sent your key again to this address. If it isn't in your inbox in a few minutes, please look in spam or promotions. It comes from Kaleo Dock.

**Step:**
1. `find` their email. If nothing is found, ask for the transaction ID from Paddle's receipt (it starts with `txn_`), and `find` that.
2. `resend`. If they want it at another address, ask them to write from the address they paid with, or send it from the purchase's address only.
3. If `find` says the key email was NOT sent, run `unsent` too: if it lists more purchases than this one, Loops or the database had a bad moment. Paddle keeps retrying on its own; `resend` each one that is still listed an hour later.

## 2. "My PC is gone" (lost, stolen, broken, sold)

**Answer:**
> I've freed that PC's spot on your license. You can enter the same key on your new PC now. The old one stops working with it the next time it checks the license.

**Step:**
1. `find` their email. The gone PC is usually the one with the oldest last seen.
2. `release` it, with the reason, for example `--reason "PC stolen"`. That PC stays off until someone types the key into it again, so a stolen PC doesn't come back on its own.
3. If you can't tell which one, ask them when they last used each PC.

## 3. "It says my key is already active on 3 PCs"

**Answer:**
> Your key works on 3 PCs at a time. On a PC you don't use any more, open Kaleo Dock's Settings, then License, and press Release this PC, then activate on the new one. If you can't reach that PC, tell me which one it is and I'll free it for you.

**Step:** if they can't reach it, do as in 2.

## 4. "I want a refund"

**Answer:**
> No problem. I've refunded your purchase in full. Paddle sends the money back to the card or account you paid with, and your bank may take a few days to show it. Your key stops working at its next license check.

**Step:**
1. Check it's within 14 days of buying (`find` shows the date). The refund policy says 14 days, no reason needed. After that, decide yourself.
2. Refund in Paddle (Transactions, the purchase, Refund, full amount). Paddle tells the site, and the key stops working on its own.
3. `refund` to check. It should say the license is marked refunded, or that it already was.

## 5. "My taskbar is gone" or "the taskbar didn't come back"

**Answer:**
> Sorry about that. Please try these in order:
> 1. Open Kaleo Dock, then quit it again: right-click an empty part of the dock and choose Quit Kaleo Dock.
> 2. Sign out of Windows and sign in again.
> 3. In Windows Settings, Personalization, Taskbar, check Automatically hide the taskbar.
>
> The full steps are here: https://kaleodock.com/docs/bring-back-the-taskbar
>
> If it's still gone, please reply with the text from Copy diagnostics (right-click the dock, Copy diagnostics) if the dock opens.

**Step:** if they send diagnostics, read the watchdog lines at the end, and pass them to the app's lead if it isn't one of the steps above.

## 6. "My antivirus or Windows SmartScreen warns about the installer"

**Answer:**
> That's expected for now. The installer isn't signed yet, so Windows doesn't know it. In the blue box, click More info, then Run anyway. Please download it only from kaleodock.com. Steps: https://kaleodock.com/docs/install

**Step:** if an antivirus deletes the file, ask for the antivirus's name and the exact message. Don't tell them to turn their antivirus off. Note it for the code signing decision (the app's docs/code-signing.md).

## 7. "Does it work on Windows 10?"

**Answer:**
> Yes, Kaleo Dock works on Windows 10 and Windows 11. You can try every feature free for 7 days before you buy.

## 8. "Does it work on an ARM PC?" (Surface Pro X, Snapdragon laptops)

**Answer:**
> Kaleo Dock is built for x64 PCs, and we haven't tested it on ARM PCs yet, so I can't promise it works there. The 7-day trial is free, with every feature, so you can see on your own PC before you buy.

**Step:** if they try, ask how it went, and pass it on to the app's lead.

## 9. "I need an invoice"

**Answer:**
> Paddle, which sells Kaleo Dock for us, sent the receipt to the email you paid with. You can also look up your order and its receipt at https://paddle.net with that email.

**Step:** if they can't find it, look the purchase up in Paddle (Transactions, their email) and send them the receipt from there. If they need company details on it, ask Paddle's support how, rather than promising it.

## 10. "Could you add ...?" (a feature or a widget)

**Answer:**
> Thank you, that's a good idea. I've written it down. I can't say when or whether it comes, but every wish is read. What's planned is here: https://kaleodock.com/roadmap. For a widget, you can also use Request a widget on https://kaleodock.com/widgets.

**Step:** add it to the wish list you keep. Don't promise a date.
