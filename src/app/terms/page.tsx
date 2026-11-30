import type { Metadata } from "next";
import Link from "next/link";
import { LegalPage } from "@/components/PageShell";

export const metadata: Metadata = {
  title: "Terms (draft) | Kaleo Dock",
  description: "The terms for buying and using Kaleo Dock.",
  robots: { index: false, follow: true },
};

export default function TermsPage() {
  return (
    <LegalPage
      title="Terms"
      updated="30 November 2026"
      intro={
        <p>
          These are the terms for buying and using Kaleo Dock. They&rsquo;re written to be read, not skimmed past. If something here is unclear, write to me and I&rsquo;ll explain it.
        </p>
      }
    >
      <h2>Who you&rsquo;re dealing with</h2>
      <p>
        Kaleo Dock is made by Zemichael Muluken Belay (&ldquo;I&rdquo;, &ldquo;me&rdquo;), an individual developer based in Addis Ababa, Ethiopia.
      </p>
      <p>
        My order process is run by my online reseller Paddle.com. Paddle.com is the Merchant of Record for all my orders. Paddle handles payment, sales tax and VAT, invoices, and
        customer service for orders, including returns and refunds. When you buy, Paddle&rsquo;s{" "}
        <a href="https://www.paddle.com/legal/checkout-buyer-terms">buyer terms</a> also apply to the purchase.
      </p>

      <h2>What you get</h2>
      <ul>
        <li>A lifetime license for Kaleo Dock, for a one-time payment of $6.99. Tax is included in the price you see at checkout.</li>
        <li>No subscription and no renewals.</li>
        <li>One license per purchase. Each license works on up to 3 PCs.</li>
        <li>All future updates, including new major versions.</li>
      </ul>

      <h2>Free trial</h2>
      <p>
        You can try every feature free for 7 days before you buy. The trial is handled inside the app and starts when you first install Kaleo Dock. When it ends, you can buy a
        license or activate one you already have.
      </p>
      <p>
        If you buy and change your mind, you can ask for a full refund within 14 days of buying. The <Link href="/refund">refund policy</Link> explains how.
      </p>

      <h2>What it runs on</h2>
      <p>
        Kaleo Dock runs on Windows 10 and Windows 11. It replaces the taskbar while it&rsquo;s running, but it never modifies Windows. Close it and your normal taskbar is back.
      </p>

      <h2>Your license key</h2>
      <p>
        After you buy, you get a license key by email. The key is for you. Please don&rsquo;t share it, sell it or post it publicly. Kaleo Dock checks the key with my license
        server, as described in the <Link href="/privacy">privacy policy</Link>.
      </p>

      <h2>What you can&rsquo;t do</h2>
      <ul>
        <li>Share, resell or give away your license key, or sell copies of Kaleo Dock.</li>
        <li>Get around the license check, or help other people do it.</li>
        <li>Reverse engineer, decompile or modify the app, except where the law where you live says you may.</li>
      </ul>

      <h2>Widgets and other services</h2>
      <p>
        Some widgets show information from other services, such as weather. Those widgets only connect when you turn them on, and those services have their own terms. I
        can&rsquo;t promise any of them will stay available, and a widget may change or stop working if its service changes.
      </p>

      <h2>Support</h2>
      <p>
        If something isn&rsquo;t working, email me at <a href="mailto:hello@kaleodock.com">hello@kaleodock.com</a>. For questions about a payment, a receipt or a refund, you can also contact Paddle at{" "}
        <a href="https://paddle.net">paddle.net</a>.
      </p>

      <h2>No guarantees</h2>
      <p>
        I build Kaleo Dock carefully and test it, but software has bugs. As far as the law allows, Kaleo Dock is provided &ldquo;as is&rdquo;, without promises that it will work
        without interruption or suit every setup. As far as the law allows, I&rsquo;m not responsible for indirect losses, and my total responsibility to you is limited to what you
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
        If I change these terms, I&rsquo;ll update this page and the date at the top. Changes won&rsquo;t take away anything you&rsquo;ve already paid for.
      </p>

      <h2>Which law applies</h2>
      <p>These terms are governed by the laws of Ethiopia. That doesn&rsquo;t take away protections you have under consumer law where you live.</p>

      <h2>Contact</h2>
      <p>
        Zemichael Muluken Belay, Addis Ababa, Ethiopia. Email: <a href="mailto:hello@kaleodock.com">hello@kaleodock.com</a>.
      </p>
    </LegalPage>
  );
}
