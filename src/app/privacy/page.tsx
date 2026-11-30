import type { Metadata } from "next";
import Link from "next/link";
import { LegalPage } from "@/components/PageShell";

export const metadata: Metadata = {
  title: "Privacy (draft) | Kaleo Dock",
  description: "What Kaleo Dock and this website collect, and why.",
  robots: { index: false, follow: true },
};

export default function PrivacyPage() {
  return (
    <LegalPage
      title="Privacy"
      updated="30 November 2026"
      intro={
        <>
          <p>The short version:</p>
          <ul>
            <li>Kaleo Dock has no account and no telemetry. It doesn&rsquo;t track what you do on your PC.</li>
            <li>The app only connects to the internet to check your license, and for widgets you turn on.</li>
            <li>When you buy, Paddle handles your payment. I get what I need to send your license key and help you.</li>
            <li>I don&rsquo;t sell your data or use it for ads.</li>
          </ul>
        </>
      }
    >
      <h2>Who is responsible</h2>
      <p>
        Kaleo Dock is made by Zemichael Muluken Belay, an individual developer based in Addis Ababa, Ethiopia. I&rsquo;m responsible for the personal data described here. You
        can reach me at <a href="mailto:hello@kaleodock.com">hello@kaleodock.com</a>.
      </p>

      <h2>The app</h2>
      <p>
        Kaleo Dock doesn&rsquo;t need an account, and it has no telemetry, analytics or ads. Your settings, Scenes and layouts are stored on your PC. The 7-day free trial is
        handled inside the app and doesn&rsquo;t need an account either.
      </p>
      <p>The app connects to the internet in two cases only:</p>
      <ul>
        <li>
          <strong>License check.</strong> Kaleo Dock checks your license key with my license server. That request sends only your license key and an anonymous device
          ID, which lets one license work on up to 3 PCs. I use it only to confirm your license is valid.
        </li>
        <li>
          <strong>Widgets you turn on.</strong> A widget that shows outside information connects to that information&rsquo;s service. For example, a weather widget asks a
          weather service for the forecast for the place you choose. These requests go from your PC straight to that service, which may see your IP address. They don&rsquo;t pass
          through me. Widgets you leave off don&rsquo;t connect to anything.
        </li>
      </ul>

      <h2>When you buy</h2>
      <p>
        Paddle is the Merchant of Record for Kaleo Dock, which means Paddle sells the license to you and handles payment, tax, receipts and refunds. Paddle collects the details
        needed for that, such as your email address, country and payment method, under{" "}
        <a href="https://www.paddle.com/legal/privacy">Paddle&rsquo;s privacy policy</a>. I never see your full card details.
      </p>
      <p>
        Paddle shares order details with me, including your email address, country, what you bought and when. I use them to send your license key, answer support requests and
        process refunds.
      </p>

      <h2>Emails</h2>
      <p>
        I email you your license key and reply when you write to me. I don&rsquo;t send marketing emails. License emails are sent through Resend, which processes your
        email address only to deliver them.
      </p>

      <h2>This website</h2>
      <ul>
        <li>The site has no analytics, no ad trackers and no tracking cookies.</li>
        <li>The fonts are served from this site, not from a third party.</li>
        <li>
          The weather widgets on this site show the weather in Addis Ababa, from Open-Meteo. Your browser asks Open-Meteo for it directly, so Open-Meteo sees your IP address. The
          site never asks for your location.
        </li>
        <li>
          The site is hosted by Vercel. Like most hosts, Vercel processes technical request data, such as your IP address and browser, to deliver pages and keep the site secure.
        </li>
        <li>
          When you point at or click a Buy button, the site loads Paddle&rsquo;s checkout from Paddle. The checkout runs on Paddle&rsquo;s systems and may use cookies that Paddle
          needs for payment and fraud prevention.
        </li>
      </ul>

      <h2>How long I keep things</h2>
      <p>
        Paddle keeps the transaction records for your purchase, under its own policy. I keep license records while your license is active. I keep support emails as long as they&rsquo;re useful for helping you, then delete them.
      </p>

      <h2>Your choices</h2>
      <p>
        You can ask me for a copy of the personal data I hold about you, ask me to correct it, or ask me to delete it. I&rsquo;ll do it unless the law requires me to keep a
        record, for example of a sale. For data Paddle holds, you can also contact Paddle at <a href="https://paddle.net">paddle.net</a>. You can also complain to the data
        protection authority where you live.
      </p>

      <h2>Children</h2>
      <p>Kaleo Dock isn&rsquo;t aimed at children, and I don&rsquo;t knowingly collect data from them.</p>

      <h2>Changes</h2>
      <p>
        If this policy changes, I&rsquo;ll update this page and the date at the top. If a change affects how your data is used, I&rsquo;ll say so clearly here first. See also the{" "}
        <Link href="/terms">terms</Link>.
      </p>
    </LegalPage>
  );
}
