import type { Metadata } from "next";
import Link from "next/link";
import { PageShell } from "@/components/PageShell";
import { INSTALLER_URL, LAUNCHED } from "@/lib/launch";
import { IS_PRODUCTION } from "@/lib/paddle";
import { ThanksBeforeLaunch } from "./BeforeLaunch";
import { BLUR } from "@/lib/paintedBlur";
import { SCENE_COUNT } from "@/lib/scenes";
import { SUPPORT_EMAIL, SUPPORT_MAILTO } from "@/lib/site";
import { SentTo } from "./SentTo";

export const metadata: Metadata = {
  title: "Thanks | Kaleo Dock",
  description: "Your Kaleo Dock license key is on its way.",
  robots: { index: false, follow: false },
};

const STEPS = [
  { title: "Install Kaleo Dock", body: "Run the installer. It takes about 30 seconds on Windows 10 or 11." },
  { title: "Paste your key", body: "Open Kaleo Dock, choose Activate and paste the key from the email. One key works on up to 3 PCs." },
  { title: `Press Alt + 1 to ${SCENE_COUNT}`, body: "Each Scene changes the wallpaper, the dock, the widgets and Do Not Disturb at once." },
];

/**
 * After the Paddle checkout (checkout round): the key is on its way by email,
 * the download, and three steps. The legal pages' header and cards (lgl-*), so
 * no new style. The installer link is a placeholder until the file is published
 * (INSTALLER_URL in src/lib/launch.ts).
 */
export default function ThanksPage() {
  // Production keeps the current page until launch; previews show the new one.
  if (IS_PRODUCTION && !LAUNCHED) return <ThanksBeforeLaunch />;
  return (
    <PageShell flush band={false} page="thanks">
      <div className="lgl">
        <header className="lgl-head">
          {/* eslint-disable-next-line @next/next/no-img-element -- a pre-sized WebP export with its own blur placeholder */}
          <img className="lgl-head-art" src="/painted/backdrop/pricing.webp" alt="" aria-hidden width={1920} height={1200} decoding="async" fetchPriority="high" draggable={false} style={{ backgroundImage: `url("${BLUR.pricing}")` }} />
          <div className="lgl-head-in site-wrap is-bleed">
            <h1 className="t-hero lgl-title">Thanks. It&rsquo;s yours.</h1>
            <p className="lgl-meta">
              <span className="lgl-chip is-strong">Payment complete</span>
            </p>
          </div>
        </header>

        <div className="lgl-main site-wrap is-bleed">
          <article className="lgl-col mx-auto">
            <div className="lgl-plain">
              <h2 className="t-h3 text-[var(--lgl-ink)]">Your license key</h2>
              <div className="lgl-plain-body">
                <SentTo />
              </div>
              <a href={INSTALLER_URL} className="btn-primary t-button mt-5 inline-flex h-[52px] items-center justify-center gap-2 rounded-[14px] px-[22px] max-md:w-full">
                <svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor" aria-hidden>
                  <path d="M3.5 13h9a.5.5 0 0 1 .09 1H3.5a.5.5 0 0 1-.09-1h9.09-9ZM7.91 1.01 8 1a.5.5 0 0 1 .5.41V10.3l2.65-2.65a.5.5 0 0 1 .64-.06l.07.06c.17.17.2.44.06.64l-.06.07-3.5 3.5a.5.5 0 0 1-.64.06l-.07-.06-3.5-3.5a.5.5 0 0 1 .64-.76l.07.06L7.5 10.3V1.5a.5.5 0 0 1 .41-.5L8 1l-.09.01Z" />
                </svg>
                Download Kaleo Dock
              </a>
            </div>

            {STEPS.map((s, i) => (
              <section key={s.title} className="lgl-sec" aria-labelledby={`step-${i + 1}`}>
                <h2 id={`step-${i + 1}`} className="lgl-h">
                  <span className="lgl-n" aria-hidden>
                    {i + 1}.
                  </span>
                  <span>{s.title}</span>
                </h2>
                <div className="lgl-sec-body">
                  <p>{s.body}</p>
                </div>
              </section>
            ))}

            <aside className="lgl-write" aria-label="Write to us">
              <span className="lgl-write-icon" aria-hidden>
                <svg width="20" height="20" viewBox="0 0 16 16" fill="currentColor" aria-hidden>
                  <path d="M2 6.04V11c0 1.1.9 2 2 2h8a2 2 0 0 0 2-2V5a2 2 0 0 0-2-2H4a2 2 0 0 0-2 2v1.04ZM4 4h8a1 1 0 0 1 1 1v.74L8 8.44 3 5.74V5a1 1 0 0 1 1-1Zm-1 2.88 4.76 2.56a.5.5 0 0 0 .48 0L13 6.88V11a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V6.88Z" />
                </svg>
              </span>
              <div className="lgl-write-text">
                <p className="lgl-write-label">No key after 15 minutes?</p>
                <a href={SUPPORT_MAILTO} className="lgl-write-mail">
                  {SUPPORT_EMAIL}
                </a>
                <p className="lgl-write-note">
                  Check spam first, then write with the order number from your Paddle receipt. Changed your mind? A full refund within 14 days, see the{" "}
                  <Link href="/refund">refund policy</Link>.
                </p>
              </div>
            </aside>
          </article>
        </div>
      </div>
    </PageShell>
  );
}
