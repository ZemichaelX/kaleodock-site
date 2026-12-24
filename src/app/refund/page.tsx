import type { Metadata } from "next";
import Link from "next/link";
import { LegalPage } from "@/components/PageShell";
import { SUPPORT_EMAIL, SUPPORT_MAILTO, socialMeta } from "@/lib/site";
import { SHOW_CHECKOUT_FLOW, LEGAL_DRAFT } from "@/lib/launch";

// KD-183: worked out at each render, not once per server process: the share image follows the
// price of now (lib/site.ts, shareImage) when the page is renewed after the price switch.
export function generateMetadata(): Metadata {
  return {
    title: `Refund policy${LEGAL_DRAFT ? " (draft)" : ""} | Kaleo Dock`,
    description: "A full refund within 14 days of buying Kaleo Dock.",
    robots: { index: !LEGAL_DRAFT, follow: true },
    alternates: { canonical: "/refund" },
    ...socialMeta("/refund", `Refund policy${LEGAL_DRAFT ? " (draft)" : ""} | Kaleo Dock`, "A full refund within 14 days of buying Kaleo Dock."),
  };
}

export default function RefundPage() {
  return (
    <LegalPage
      page="refund"
      title="Refund policy"
      updated="20 December 2026"
      summary={
        <ul>
          <li>Full refund within 14 days of buying. No reason needed.</li>
          <li>
            Ask at <a href="https://paddle.net">paddle.net</a>, or email <a href={SUPPORT_MAILTO}>{SUPPORT_EMAIL}</a>.
          </li>
          <li>After 14 days, we look at each request case by case.</li>
        </ul>
      }
      intro={
        <p>
          If you buy and it isn&rsquo;t right for you, you can get a full refund within 14 days of buying. You don&rsquo;t need to give a reason.
        </p>
      }
    >
      <h2>How to ask for a refund</h2>
      <p>Paddle is the Merchant of Record for Kaleo Dock, so Paddle processes refunds. Either of these works:</p>
      <ul>
        <li>
          Go to <a href="https://paddle.net">paddle.net</a>, find your order with the email you used, and ask for a refund there.
        </li>
        <li>
          Or email us at <a href={SUPPORT_MAILTO}>{SUPPORT_EMAIL}</a> with the email you bought with. We&rsquo;ll ask Paddle to refund you.
        </li>
      </ul>

      <h2>What happens next</h2>
      <ul>
        <li>The refund goes back to the payment method you used, for the full amount you paid, tax included.</li>
        <li>Your bank or card provider decides how long it takes to show up.</li>
        <li>
          {SHOW_CHECKOUT_FLOW
            ? "Your license key stops working once the refund goes through, on every PC it was activated on, the next time Kaleo Dock checks it. Quit Kaleo Dock and uninstall it, and your normal taskbar is back."
            : "Your license key stops working once the refund goes through. Quit Kaleo Dock and uninstall it, and your normal taskbar is back."}
        </li>
      </ul>

      <h2>Try before you buy</h2>
      <p>
        Kaleo Dock has a free 7-day trial with every feature and no card, so you can see if it suits your PC before you pay. The 14-day refund still applies after you buy.
      </p>

      <h2>After 14 days</h2>
      <p>
        After 14 days, we look at refund requests case by case, and refunds are at our discretion.
      </p>
      <p>This policy doesn&rsquo;t take away any rights you have under consumer law where you live.</p>

      <h2>Questions</h2>
      <p>
        Write to us at <a href={SUPPORT_MAILTO}>{SUPPORT_EMAIL}</a>. The full <Link href="/terms">terms</Link> cover the rest of the purchase.
      </p>
    </LegalPage>
  );
}
