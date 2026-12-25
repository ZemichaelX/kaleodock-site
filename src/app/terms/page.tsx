import { LaunchPriceNote, PriceLineText } from "@/components/PriceText";
import type { Metadata } from "next";
import Link from "next/link";
import { LegalPage } from "@/components/PageShell";
import { SUPPORT_EMAIL, SUPPORT_MAILTO, socialMeta, TERMS_PRIVACY_UPDATED } from "@/lib/site";
import { SHOW_CHECKOUT_FLOW, LEGAL_DRAFT } from "@/lib/launch";

// KD-183: worked out at each render, not once per server process: the share image follows the
// price of now (lib/site.ts, shareImage) when the page is renewed after the price switch.
export function generateMetadata(): Metadata {
  return {
    title: `Terms${LEGAL_DRAFT ? " (draft)" : ""} | Kaleo Dock`,
    description: "The terms for buying and using Kaleo Dock.",
    robots: { index: !LEGAL_DRAFT, follow: true },
    alternates: { canonical: "/terms" },
    ...socialMeta("/terms", `Terms${LEGAL_DRAFT ? " (draft)" : ""} | Kaleo Dock`, "The terms for buying and using Kaleo Dock."),
  };
}

export default function TermsPage() {
  return (
    <LegalPage
      page="terms"
      title="Terms"
      updated={TERMS_PRIVACY_UPDATED}
      summary={
        <ul>
          <li>Try it free for 7 days first, with every feature and no card.</li>
          <li>
            <PriceLineText /> It buys a lifetime license for up to 3 PCs, with every future update.
          </li>
          <li>If you buy and change your mind, you get a full refund within 14 days.</li>
          <li>Paddle sells it for us and handles payment, tax and refunds.</li>
          <li>Your key is yours: don&rsquo;t share, resell or crack it.</li>
        </ul>
      }
      intro={
        <p>
          These are the terms for buying and using Kaleo Dock. They&rsquo;re written to be read, not skimmed past. If something here is unclear, write to us and we&rsquo;ll explain it.
        </p>
      }
    >
      <h2>Who you&rsquo;re dealing with</h2>
      <p>
        Kaleo Dock is made and sold by Kaleo Dock (&ldquo;we&rdquo;, &ldquo;us&rdquo;).
      </p>
      <p>
        Our order process is run by our online reseller Paddle.com. Paddle.com is the Merchant of Record for all our orders. Paddle handles payment, sales tax and VAT, invoices, and
        customer service for orders, including returns and refunds. When you buy, Paddle&rsquo;s{" "}
        <a href="https://www.paddle.com/legal/checkout-buyer-terms">buyer terms</a> also apply to the purchase.
      </p>

      <h2>What you get</h2>
      <ul>
        <li>A lifetime license for Kaleo Dock, for a one-time payment of the price shown at checkout
          <LaunchPriceNote />. Tax is included in the price you see at checkout.</li>
        <li>No subscription and no renewals.</li>
        <li>One license per purchase. Each license works on up to 3 PCs.</li>
        <li>All future updates, including new major versions.</li>
      </ul>

      <h2>Free trial</h2>
      <p>
        You can try Kaleo Dock free before you buy, with every feature and no card. The trial runs 7 full days (7 times 24 hours) from the first time Kaleo Dock starts. When it ends, the dock stops and your Windows taskbar comes straight back, or as soon as you leave a full-screen app. Buy a key any
        time to keep going: there&rsquo;s nothing to reinstall.
      </p>

      <h2>Refunds</h2>
      <p>
        If you buy and change your mind, you can ask for a full refund within 14 days of buying. The <Link href="/refund">refund policy</Link> explains how.
      </p>

      <h2>What it runs on</h2>
      <p>
        Kaleo Dock runs on Windows 10 and Windows 11. It replaces the taskbar while it&rsquo;s running. It runs on top of Windows and doesn&rsquo;t patch it, and settings you change through it, like dark mode, stay the way you set them. Close it and your normal taskbar is back.
      </p>

      <h2>Your license key</h2>
      {SHOW_CHECKOUT_FLOW ? (
        <>
          <p>
            After you buy, you get a license key by email from Kaleo Dock, a few minutes after Paddle&rsquo;s receipt. The key is for you. Please don&rsquo;t share it, sell it or post it
            publicly. Kaleo Dock checks the key with our license server, as described in the <Link href="/privacy">privacy policy</Link>.
          </p>
          <p>Kaleo Dock checks your license online about once a day. It keeps working for up to 30 days without a connection, then asks you to connect once. The license itself doesn&rsquo;t expire.</p>
          <p>
            You can activate one key on up to 3 PCs at a time. To use it on another PC, free a spot on one of them first (in Kaleo Dock, Settings &gt; License &gt; Release this PC), or write to us and we&rsquo;ll free one.
          </p>
        </>
      ) : (
        <>
          <p>
            After you buy, you get a license key by email. The key is for you. Please don&rsquo;t share it, sell it or post it publicly. Kaleo Dock checks the key with our license
            server, as described in the <Link href="/privacy">privacy policy</Link>.
          </p>
          <p>Kaleo Dock checks your license online about once a day. It keeps working for up to 30 days without a connection, then asks you to connect once. The license itself doesn&rsquo;t expire.</p>
        </>
      )}

      <h2>What you can&rsquo;t do</h2>
      <ul>
        <li>Share, resell or give away your license key, or sell copies of Kaleo Dock.</li>
        <li>Get around the license check, or help other people do it.</li>
        <li>Reverse engineer, decompile or modify the app, except where the law where you live says you may.</li>
      </ul>

      <h2>Widgets and other services</h2>
      <p>
        Some widgets show information from other services, such as weather. Those widgets only connect when you turn them on, and those services have their own terms. We
        can&rsquo;t promise any of them will stay available, and a widget may change or stop working if its service changes.
      </p>

      <h2>Support</h2>
      <p>
        If something isn&rsquo;t working, email us at <a href={SUPPORT_MAILTO}>{SUPPORT_EMAIL}</a>. For questions about a payment, a receipt or a refund, you can also contact Paddle at{" "}
        <a href="https://paddle.net">paddle.net</a>.
      </p>

      <h2>No guarantees</h2>
      <p>
        We build Kaleo Dock carefully and test it, but software has bugs. As far as the law allows, Kaleo Dock is provided &ldquo;as is&rdquo;, without promises that it will work
        without interruption or suit every setup. As far as the law allows, we&rsquo;re not responsible for indirect losses, and our total responsibility to you is limited to what you
        paid for your license.
      </p>
      <p>Nothing in these terms takes away rights you have under consumer law where you live.</p>

      <h2>When a license ends</h2>
      <p>
        Your license stops working if you get a refund, if a payment is reversed (a chargeback), or if you seriously break these terms, for example by publishing your key. Otherwise
        it doesn&rsquo;t expire.
      </p>

      <h2>Changes to these terms</h2>
      <p>
        If we change these terms, we&rsquo;ll update this page and the date at the top. Changes won&rsquo;t take away anything you&rsquo;ve already paid for.
      </p>

      <h2>Which law applies</h2>
      <p>These terms are governed by the laws of Ethiopia. That doesn&rsquo;t take away protections you have under consumer law where you live.</p>

      <h2>Contact</h2>
      <p>
        Kaleo Dock. Email: <a href={SUPPORT_MAILTO}>{SUPPORT_EMAIL}</a>.
      </p>
    </LegalPage>
  );
}
