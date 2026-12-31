"use client";

import { KitCheckCircle16 } from "@/components/icons/kitset/KitCheckCircle16";
import { KitCopy16 } from "@/components/icons/kitset/KitCopy16";
import { KitDownload16 } from "@/components/icons/kitset/KitDownload16";
import { KitInfo16 } from "@/components/icons/kitset/KitInfo16";
import { KitKey16 } from "@/components/icons/kitset/KitKey16";
import { KitMail16 } from "@/components/icons/kitset/KitMail16";
import { useEffect, useRef, useState } from "react";
import { SendToPc } from "@/components/SendToPc";
import { TrialActions } from "@/components/TrialActions";
import { isHandheld } from "@/lib/handheld";
import { HeroPicture } from "@/components/sections/wallpapers/HeroSceneWall";
import { DOWNLOAD_URL } from "@/lib/checkout";
import { count } from "@/lib/count";
import { INSTALLER_URL } from "@/lib/launch";
import { SUPPORT_EMAIL, SUPPORT_MAILTO, INSTALLER_FILE } from "@/lib/site";
import { wallBlur, wallColor } from "@/lib/wallImages";
import { ThanksDock } from "./ThanksDock";

/**
 * /thanks after the Paddle checkout (round 24, Figma "Purchase - Thank you" 641:46780: 1440
 * 641:46781, 390 641:47006). The Desktop Scene on Four petals, no buy button in the nav.
 *
 * - The download starts on its own once (NEXT_PUBLIC_DOWNLOAD_URL), with Download again
 *   as the fallback.
 * - The license key: /api/license/key checks the transaction with Paddle and reads its
 *   license (the webhook creates it). Asked every 2 seconds for about 30 seconds; after
 *   that, or for a transaction it doesn't know, "Your key is on its way by email."
 * - While the installer is unsigned, the SmartScreen card shows the two clicks, and the browser's
 *   hold and Smart App Control are said under Download again (KD-286, BeforeItOpens).
 */

const WALL = "four-petals-light" as const;
const POLL_MS = 2000;
const POLL_FOR_MS = 30_000;

type Key = { state: "waiting" } | { state: "ready"; key: string } | { state: "email" } | { state: "refunded" } | { state: "unknown" };

function useLicenseKey(txn: string): Key {
  const [key, setKey] = useState<Key>({ state: "waiting" });
  useEffect(() => {
    // Without a transaction the page shows no key card.
    if (!txn) return;
    let stop = false;
    let timer = 0;
    const until = Date.now() + POLL_FOR_MS;
    const ask = async () => {
      try {
        // A request that hangs counts as a dropped one (launch rehearsal): asked again, and the 30 s still end.
        const res = await fetch(`/api/license/key?txn=${encodeURIComponent(txn)}`, { cache: "no-store", signal: AbortSignal.timeout(10_000) });
        const body = (await res.json().catch(() => ({}))) as { status?: string; key?: string };
        if (stop) return;
        if (res.status === 200 && body.key) return setKey({ state: "ready", key: body.key });
        if (body.status === "revoked") return setKey({ state: "refunded" });
        // KD-153: a number Paddle doesn't know as ours is no purchase: no thanks, no "Payment received".
        if (body.status === "unknown") return setKey({ state: "unknown" });
      } catch {
        // A dropped request is asked again, like a pending one.
      }
      if (stop) return;
      if (Date.now() >= until) return setKey({ state: "email" });
      timer = window.setTimeout(ask, POLL_MS);
    };
    void ask();
    return () => {
      stop = true;
      window.clearTimeout(timer);
    };
  }, [txn]);
  return key;
}

/**
 * The download, started once per purchase (a reload doesn't start it again). KD-153: only for a
 * purchase that stands, so it waits for the key's first answer (at most 3 s, then a purchase still
 * being stored counts); never for a refunded or unknown one. KD-156: never on a phone or tablet.
 */
function useAutoDownload(txn: string, state: Key["state"]) {
  const [waited, setWaited] = useState(false);
  useEffect(() => {
    const t = window.setTimeout(() => setWaited(true), 3000);
    return () => window.clearTimeout(t);
  }, []);
  const go = state === "ready" || state === "email" || (state === "waiting" && waited);
  useEffect(() => {
    if (!go || !txn || !DOWNLOAD_URL || isHandheld()) return;
    const flag = `kd-download-${txn}`;
    try {
      if (sessionStorage.getItem(flag)) return;
      sessionStorage.setItem(flag, "1");
    } catch {
      // No storage: start it anyway.
    }
    // In a hidden frame: the installer downloads, and if the link ever fails, the error
    // stays in the frame instead of replacing this page (and the key).
    const t = window.setTimeout(() => {
      const f = document.createElement("iframe");
      f.hidden = true;
      f.src = DOWNLOAD_URL;
      document.body.appendChild(f);
    }, 400);
    return () => window.clearTimeout(t);
  }, [go, txn]);
}

/** `txn`: the purchase's Paddle transaction ID from the URL (checked on the server), "" when there is none. */
export function Thanks({ txn }: { txn: string }) {
  const key = useLicenseKey(txn);
  useAutoDownload(txn, key.state);
  // KD-153: a key that no longer works, or a number that isn't a purchase here: only that, and where to write.
  const ended = txn && (key.state === "refunded" || key.state === "unknown") ? key.state : null;
  return (
    <section className="thx" style={{ background: `url("${wallBlur(WALL)}") center / cover no-repeat, ${wallColor(WALL)}` }}>
      <div className="thx-wall" aria-hidden>
        <HeroPicture id={WALL} className="h-full w-full object-cover" />
      </div>

      <div className="thx-in site-wrap is-bleed">
        {ended ? (
          <div className="thx-main" role="status">
            <div className="thx-head">
              <h1 id="thx-title" className="thx-title">
                {ended === "refunded" ? "This key is no longer active." : "We can’t find this purchase."}
              </h1>
              <p className="thx-lead">
                {ended === "refunded"
                  ? "Its purchase was refunded or disputed, so the key doesn’t work any more. Questions about it? Write to "
                  : "If you’ve just paid, your key comes by email within a few minutes. If it doesn’t, write to "}
                <a href={SUPPORT_MAILTO} className="thx-mail">
                  {SUPPORT_EMAIL}
                </a>
                {ended === "refunded" ? "." : " with your Paddle receipt."}
              </p>
            </div>
          </div>
        ) : txn ? (
          <>
            {/* KD-156: on a phone or tablet (lib/handheld.ts), the key and the link to send to a PC. */}
            <div className="thx-main only-handheld">
              <p className="site-pill thx-pill t-label">
                <KitCheckCircle16 aria-hidden />
                Payment received
              </p>
              <div className="thx-head">
                <h1 className="thx-title">Thanks. Here&rsquo;s your key.</h1>
                <p className="thx-lead">Kaleo Dock runs on Windows 10 and 11. Send yourself the link and install it on your PC, then go to Settings, then License, and choose Enter license key.</p>
              </div>
              <KeyCard k={key} />
              <SendToPc />
            </div>
            <div className="thx-main only-pc">
              <p className="site-pill thx-pill t-label">
                <KitCheckCircle16 aria-hidden />
                Payment received
              </p>
              <div className="thx-head">
                <h1 id="thx-title" className="thx-title">
                  Thanks. Kaleo Dock <br className="thx-wide" />
                  is downloading.
                </h1>
                <p className="thx-lead">The installer is on its way to your Downloads folder. Open it when it finishes, then go to Settings, then License, and choose Enter license key.</p>
              </div>
              <div className="thx-again">
                <a href={INSTALLER_URL} download={INSTALLER_FILE} className="lw-site-btn thx-btn t-button">
                  <KitDownload16 aria-hidden />
                  Download again
                </a>
                <p className="t-small thx-ink-2 thx-wide">Didn&rsquo;t start? This gets it again.</p>
              </div>
              <InstallerNote active />
              {/* KD-304: the key first. Someone who has just paid looks for it, and below the two notes it
                  started at the screen's very edge at 1366x768. */}
              <KeyCard k={key} />
              <BeforeItOpens paid />
            </div>
            <div className="only-pc contents">
              <SmartScreen />
            </div>
          </>
        ) : (
          // Round 24b (owner): no purchase in the URL, so no claim of one. What this page is for,
          // a way to buy, and the support address for anyone who bought and lost the link.
          <div className="thx-main">
            <div className="thx-head">
              <h1 id="thx-title" className="thx-title">
                Looking for your <br className="thx-wide" />
                download?
              </h1>
              <p className="thx-lead">After checkout, this page starts the download and shows your license key. The email you get from us has both too.</p>
            </div>
            {/* Round 31: the two ways in (Trial actions), as everywhere else after launch. */}
            <TrialActions layout="auto" theme="light" className="thx-ta" />
            <p className="t-small thx-ink-2">
              Bought it and lost the email? Write to{" "}
              <a href={SUPPORT_MAILTO} className="thx-mail">
                {SUPPORT_EMAIL}
              </a>{" "}
              and we&rsquo;ll send your key again.
            </p>
          </div>
        )}
      </div>

      <ThanksDock />
    </section>
  );
}

function KeyCard({ k }: { k: Key }) {
  const [copied, setCopied] = useState(false);
  const reset = useRef(0);
  useEffect(() => () => window.clearTimeout(reset.current), []);
  const copy = async () => {
    if (k.state !== "ready") return;
    try {
      await navigator.clipboard.writeText(k.key);
      setCopied(true);
      window.clearTimeout(reset.current);
      reset.current = window.setTimeout(() => setCopied(false), 2000);
    } catch {
      // The key stays selectable to copy by hand.
    }
  };
  return (
    <div className="gc-surface thx-card thx-key">
      <div className="thx-key-head">
        <KitKey16 aria-hidden />
        <p className="thx-key-title">Your license key</p>
        <p className="t-small thx-ink-2">
          <span className="thx-phone">Up to 3 PCs</span>
          <span className="thx-wide">Works on up to 3 PCs</span>
        </p>
      </div>
      {k.state === "ready" || k.state === "waiting" ? (
        <>
          <div className="thx-key-row">
            <output className={`thx-key-box ${k.state === "waiting" ? "is-waiting" : ""}`} aria-live="polite" aria-busy={k.state === "waiting"}>
              {k.state === "ready" ? k.key : <span className="thx-ink-2">Getting your key&hellip;</span>}
            </output>
            <button type="button" className="lw-site-btn thx-btn t-button" onClick={copy} disabled={k.state !== "ready"}>
              <KitCopy16 aria-hidden />
              {copied ? (
                "Copied"
              ) : (
                <span>
                  Copy<span className="thx-phone"> key</span>
                </span>
              )}
            </button>
          </div>
          <p className="thx-note t-small thx-ink-2">
            <KitMail16 aria-hidden />
            We&rsquo;ve also emailed you your key and the download link.
          </p>
        </>
      ) : (
        <p className="thx-note t-small thx-ink-2" role="status">
          <KitMail16 aria-hidden />
          {k.state === "refunded" ? "This purchase was refunded, so its key no longer works." : "Your key is on its way by email."}
        </p>
      )}
    </div>
  );
}

/**
 * Launch rehearsal (23 Dec): the download starts in a hidden frame, so if GitHub Releases doesn't
 * answer nothing shows. Once the download has been started, /api/installer says whether the file
 * answers; if not, this line sits under Download again (/thanks and /download).
 */
export function InstallerNote({ active }: { active: boolean }) {
  const [down, setDown] = useState(false);
  useEffect(() => {
    if (!active || !DOWNLOAD_URL) return;
    let stop = false;
    fetch("/api/installer", { cache: "no-store" })
      .then((r) => r.json())
      .then((b: { ok?: boolean }) => {
        if (stop || b.ok !== false) return;
        setDown(true);
        count("Download Failed");
      })
      .catch(() => {
        // Our own site didn't answer: the visitor's connection, nothing to say about the installer.
      });
    return () => {
      stop = true;
    };
  }, [active]);
  if (!down) return null;
  return (
    <p className="t-small thx-ink-2 thx-dl-down" role="status">
      Our download server isn&rsquo;t answering right now, so the installer may not have started. Try Download again in a few minutes, or write to{" "}
      <a href={SUPPORT_MAILTO} className="thx-mail">
        {SUPPORT_EMAIL}
      </a>
      .
    </p>
  );
}

/**
 * KD-286 (round 2G): Kaleo Dock launches unsigned (owner, 24 Dec). Two walls come before the
 * SmartScreen box, said next to the download button (/download, /thanks):
 *
 * - The browser's hold: Edge keeps back a file it hasn't seen often ("isn't commonly downloaded")
 *   until it is kept. Microsoft's pages don't name Edge's labels; these are Edge's own.
 * - Smart App Control stops an unsigned app on a PC where it is on. Microsoft: "There is currently
 *   no way to bypass Smart App Control protection for individual apps" (Smart App Control FAQ);
 *   Windows 11 only; its state is under Windows Security, App & browser control. Said plainly,
 *   with no advice to switch it off.
 *
 * In the main column, not in the SmartScreen card: made that much taller, the card's last line
 * reached the copper petal at 1366x768 and read 2.4:1 through the glass (CI, contrast).
 * `paid`: on /thanks the buyer has paid, so the refund, not the trial, is what they need to know.
 */
export function BeforeItOpens({ paid }: { paid: boolean }) {
  return (
    <aside className="gc-surface thx-card dl-after thx-before" aria-label="Before the installer opens">
      <div className="thx-before-part">
        <div className="thx-key-head">
          <KitDownload16 aria-hidden />
          <h2 className="thx-key-title">If your browser holds the file</h2>
        </div>
        <p className="t-small thx-ink-2">Edge may say the file isn&rsquo;t commonly downloaded. Choose the three dots beside it, then Keep. Then choose Show more, and Keep anyway.</p>
      </div>
      <div className="thx-before-part">
        <div className="thx-key-head">
          <KitInfo16 aria-hidden />
          <h2 className="thx-key-title">If Smart App Control is on</h2>
        </div>
        <p className="t-small thx-ink-2">
          A Windows&nbsp;11 PC with Smart App Control switched on can&rsquo;t open Kaleo Dock for now. To see whether yours is on, open Windows Security, then App &amp; browser control.{" "}
          {paid ? "If it is, ask for a refund within 14 days, no reason needed." : "The trial is free, so you find out before you pay anything."}
        </p>
      </div>
    </aside>
  );
}

/** While the installer is unsigned: the two clicks through Windows SmartScreen, drawn as the dialog looks (/thanks and /download). */
export function SmartScreen() {
  return (
    <aside className="gc-surface thx-card thx-smart" aria-labelledby="thx-smart-title">
      <h2 id="thx-smart-title" className="thx-smart-title">
        If Windows shows a blue box
      </h2>
      <p className="t-small thx-ink-2">Windows SmartScreen pauses new apps it hasn&rsquo;t seen much yet. Two clicks get you past this box.</p>
      <ol className="thx-steps">
        <li>
          <p className="thx-step">
            <span className="thx-n" aria-hidden>
              1
            </span>
            Click More info.
          </p>
          <div className="thx-ss" aria-hidden>
            <p className="thx-ss-title">Windows protected your PC</p>
            <span className="thx-ss-line" style={{ width: 220 }} />
            <span className="thx-ss-line" style={{ width: 170 }} />
            <span className="thx-ss-link">More info</span>
            <span className="thx-ss-btns">
              <span className="thx-ss-btn">Don&rsquo;t run</span>
            </span>
          </div>
        </li>
        <li>
          <p className="thx-step">
            <span className="thx-n" aria-hidden>
              2
            </span>
            Click Run anyway. The installer opens.
          </p>
          <div className="thx-ss" aria-hidden>
            <p className="thx-ss-title">Windows protected your PC</p>
            <p className="thx-ss-meta">
              App: {INSTALLER_FILE}
              <br />
              Publisher: Unknown publisher
            </p>
            <span className="thx-ss-btns">
              <span className="thx-ss-btn is-on">Run anyway</span>
              <span className="thx-ss-btn">Don&rsquo;t run</span>
            </span>
          </div>
        </li>
      </ol>
      <p className="t-small thx-ink-2">
        Still stuck? Email{" "}
        <a href={SUPPORT_MAILTO} className="thx-mail">
          {SUPPORT_EMAIL}
        </a>
      </p>
    </aside>
  );
}
