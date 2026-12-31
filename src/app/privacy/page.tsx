import type { Metadata } from "next";
import Link from "next/link";
import { LegalPage } from "@/components/PageShell";
import { SUPPORT_EMAIL, SUPPORT_MAILTO, socialMeta, PRIVACY_UPDATED } from "@/lib/site";
import { SHOW_CHECKOUT_FLOW, LEGAL_DRAFT } from "@/lib/launch";

// KD-183: worked out at each render, not once per server process: the share image follows the
// price of now (lib/site.ts, shareImage) when the page is renewed after the price switch.
export function generateMetadata(): Metadata {
  return {
    title: `Privacy${LEGAL_DRAFT ? " (draft)" : ""} | Kaleo Dock`,
    description: "What Kaleo Dock and this website collect, and why.",
    robots: { index: !LEGAL_DRAFT, follow: true },
    alternates: { canonical: "/privacy" },
    ...socialMeta("/privacy", `Privacy${LEGAL_DRAFT ? " (draft)" : ""} | Kaleo Dock`, "What Kaleo Dock and this website collect, and why."),
  };
}

export default function PrivacyPage() {
  return (
    <LegalPage
      page="privacy"
      title="Privacy"
      updated={PRIVACY_UPDATED}
      intro={
        <>
          <p>The short version:</p>
          <ul>
            <li>Kaleo Dock has no account and no telemetry. It doesn&rsquo;t track what you do on your PC.</li>
            <li>The app only connects to the internet to check your license, to check for updates, to download extra wallpapers you pick, and for widgets you turn on.</li>
            <li>When you buy, Paddle handles your payment. We get what we need to send your license key and help you.</li>
            <li>We don&rsquo;t sell your data or use it for ads.</li>
          </ul>
        </>
      }
    >
      <h2>Who is responsible</h2>
      <p>
        Kaleo Dock is responsible for the personal data described here. You can reach us at <a href={SUPPORT_MAILTO}>{SUPPORT_EMAIL}</a>.
      </p>

      <h2>The app</h2>
      <p>
        Kaleo Dock doesn&rsquo;t need an account, and it has no telemetry, analytics or ads. Your settings, Scenes and layouts are stored on your PC. Your license key is checked
        with only the key and an anonymous device ID.
      </p>
      <p>The app connects to the internet in five cases only:</p>
      <ul className="is-compact">
        <li>
          <strong>License check.</strong> Kaleo Dock checks your license key with our license server. That request sends only your license key and an anonymous device
          ID, which lets one license work on up to 3 PCs. We use it only to confirm your license is valid. To stop abuse, the license server counts the requests from
          each IP address for a minute at a time. That count is kept in memory only, never stored, and the address is used for nothing else.
          {SHOW_CHECKOUT_FLOW && (
            <>
              {" "}
              We store a scrambled form (a hash) of that device ID, with when it was activated, when it last checked the license and when it was deactivated, and never the ID itself. We don&rsquo;t store your key either,
              only a hash of it.
            </>
          )}
        </li>
        <li>
          <strong>Calendar.</strong> If you paste a calendar link, the app downloads it straight from your calendar&rsquo;s server to your PC, about every 15 minutes while
          something uses it. Nothing goes to us.
        </li>
        <li>
          <strong>Update check.</strong> Kaleo Dock checks for a new version at most once a day. That request sends nothing about you or your PC beyond what any download
          sends. It&rsquo;s on by default, and you can turn it off in Settings.
        </li>
        <li>
          <strong>Extra wallpapers.</strong> The first time you pick one of the extra wallpapers, the app downloads it from GitHub Releases
          (ZemichaelX/kaleodock-releases). GitHub sees what any download shows it, like your IP address. We get nothing.
        </li>
        <li>
          <strong>Widgets you turn on.</strong> A widget that shows outside information connects to that information&rsquo;s service. These requests go from your PC straight
          to that service, which may see your IP address. They don&rsquo;t pass through us. For weather, the app sends your approximate location to MET Norway (api.met.no) to
          get the forecast. Nothing else. Widgets you leave off don&rsquo;t connect to anything.
        </li>
      </ul>
      <p>Some features work on your PC only:</p>
      <ul className="is-compact">
        <li>
          <strong>Notifications.</strong> The bell lists your Windows notifications. They&rsquo;re read on your PC only, only with Windows&rsquo; notification access on, and never
          sent anywhere.
        </li>
        <li>
          <strong>Mic and camera.</strong> Whether the mic or camera is on is read on this PC only.
        </li>
        <li>
          <strong>Connected accounts.</strong> If you connect an account in a widget, its sign-in is kept on your PC, in Windows Credential Manager. It never comes to us, and
          uninstalling Kaleo Dock deletes it.
        </li>
        <li>
          <strong>Do not disturb.</strong> If you switch Windows&rsquo; Do not disturb yourself, it stays as you left it. A change Kaleo Dock makes for a Scene or a Smart moment is put back when that ends or Kaleo Dock quits.
        </li>
      </ul>

      <h2>When you buy</h2>
      <p>
        Paddle is the Merchant of Record for Kaleo Dock, which means Paddle sells the license to you and handles payment, tax, receipts and refunds. Paddle collects the details
        needed for that, such as your email address, country and payment method, under{" "}
        <a href="https://www.paddle.com/legal/privacy">Paddle&rsquo;s privacy policy</a>. We never see your full card details.
      </p>
      {SHOW_CHECKOUT_FLOW ? (
        <p>
          From each order we keep your email address, Paddle&rsquo;s order and customer numbers, which price you paid and when. We use them to send your license key, answer support
          requests and process refunds.
        </p>
      ) : (
        <p>
          Paddle shares order details with us, including your email address, country, what you bought and when. We use them to send your license key, answer support requests and
          process refunds.
        </p>
      )}

      <h2>Emails</h2>
      <p>
        We email you your license key and reply when you write to us. We don&rsquo;t send marketing emails, apart from the launch email below if you asked for it. License emails are sent through Loops, which processes your email address only to deliver them.
      </p>
      <p>
        If you signed up for the launch email, we keep that address in Loops to tell you when Kaleo Dock is out. Every one of those emails has an unsubscribe link, and you can ask us
        to delete the address at any time.
      </p>

      <h2>This website</h2>
      <ul>
        <li>
          The site counts visits: the pages and sections you see, what you click, like a Scene, a question or a download, and how long you stay. We use it to see what
          works. There are no ad trackers and no tracking cookies, and nothing is stored in your browser for this. Each visit gets a random number that is gone when you close or
          reload the page, so we can&rsquo;t tell that you came back.
        </li>
        <li>
          Along with those counts go your country, the kind of device, whether it runs Windows, and the site that linked you here. Never your name, email or IP address, and
          nothing you type. Amplitude keeps the counts for us in the EU. If your browser sends Do Not Track or Global Privacy Control, your visit isn&rsquo;t counted.
        </li>
        {SHOW_CHECKOUT_FLOW && (
          <li>If you buy, the visit&rsquo;s random number goes with your order at Paddle, so we can see which visit led to the sale. We count the sale with its price, never your name or email.</li>
        )}
        <li>The fonts are served from this site, not from a third party.</li>
        <li>
          The clock at the top of the home page and the one in Try the dock here show your own device&rsquo;s time. It is read in your browser and sent nowhere. The weather
          and every other picture show a fixed sample, and the site never asks for your location.
        </li>
        <li>
          The site is hosted by Vercel. Like most hosts, Vercel processes technical request data, such as your IP address and browser, to deliver pages and keep the site secure.
        </li>
        <li>
          If you request a widget on the Widgets page, we store what you wrote and, only if you give one, an email address for a reply. Support gets a copy by email through Loops.
          Each request is kept so we can decide what to build next. To stop abuse, the server counts requests per network address in memory for 10 minutes and never stores the address.
        </li>
        <li>
          When you click a Buy button, the site loads Paddle&rsquo;s checkout from Paddle. The checkout runs on Paddle&rsquo;s systems and may use cookies that Paddle
          needs for payment and fraud prevention.
        </li>
      </ul>

      <h2>How long we keep things</h2>
      <p>
        Paddle keeps the transaction records for your purchase, under its own policy.{" "}
        {SHOW_CHECKOUT_FLOW
          ? "We keep license records as long as the license exists, and after a refund too, so a refunded key stays switched off."
          : "We keep license records while your license is active."} We keep support emails as long as they&rsquo;re useful for helping you, then delete them.
      </p>

      <h2>Your choices</h2>
      <p>
        You can ask us for a copy of the personal data we hold about you, ask us to correct it, or ask us to delete it. We&rsquo;ll do it unless the law requires us to keep a
        record, for example of a sale. For data Paddle holds, you can also contact Paddle at <a href="https://paddle.net">paddle.net</a>. You can also complain to the data
        protection authority where you live.
      </p>

      <h2>Children</h2>
      <p>Kaleo Dock isn&rsquo;t aimed at children, and we don&rsquo;t knowingly collect data from them.</p>

      <h2>Changes</h2>
      <p>
        If this policy changes, we&rsquo;ll update this page and the date at the top. If a change affects how your data is used, we&rsquo;ll say so clearly here first. See also the{" "}
        <Link href="/terms">terms</Link>.
      </p>
    </LegalPage>
  );
}
