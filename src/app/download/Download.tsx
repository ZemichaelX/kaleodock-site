"use client";

import { KitCalendar16 } from "@/components/icons/kitset/KitCalendar16";
import { KitCheckCircle16 } from "@/components/icons/kitset/KitCheckCircle16";
import { KitDownload16 } from "@/components/icons/kitset/KitDownload16";
import { KitHourglass16 } from "@/components/icons/kitset/KitHourglass16";
import { KitKey16 } from "@/components/icons/kitset/KitKey16";
import { KitMonitor16 } from "@/components/icons/kitset/KitMonitor16";
import { useEffect } from "react";
import { BuyButton } from "@/components/BuyButton";
import { RefundNote } from "@/components/RefundNote";
import { usePrice } from "@/components/PriceProvider";
import { HeroPicture } from "@/components/sections/wallpapers/HeroSceneWall";
import { DOWNLOAD_URL } from "@/lib/checkout";
import { count, triedNow } from "@/lib/count";
import { INSTALLER_URL } from "@/lib/launch";
import { INSTALLER_FILE } from "@/lib/site";
import { wallBlur, wallColor } from "@/lib/wallImages";
import { SendToPc } from "@/components/SendToPc";
import { isHandheld } from "@/lib/handheld";
import { BeforeItOpens, InstallerNote, SmartScreen } from "../thanks/Thanks";
import { ThanksDock } from "../thanks/ThanksDock";

/**
 * /download (round 31, Figma "Downloaded the trial" 687:63205 / 687:63422): /thanks's desktop
 * (Four petals, the Desktop Scene's keys and dock), the trial in place of the key.
 *
 * - The installer starts once per visit (NEXT_PUBLIC_DOWNLOAD_URL), Download again as the fallback.
 * - After your 7 days: the reminders (48 and 24 hours before the end, app PR 333, KD-288), the end,
 *   and Buy with the Refund note.
 * - While the installer is unsigned, the SmartScreen card shows the two clicks, and the browser's
 *   hold and Smart App Control are said under Download again (KD-286, BeforeItOpens).
 */

const WALL = "four-petals-light" as const;

function useAutoDownload() {
  useEffect(() => {
    // KD-156: a phone or tablet can't run the installer, so nothing downloads there.
    if (!DOWNLOAD_URL || isHandheld()) return;
    const flag = "kd-download-trial";
    try {
      if (sessionStorage.getItem(flag)) return;
      sessionStorage.setItem(flag, "1");
    } catch {
      // No storage: start it anyway.
    }
    // In a hidden frame, as on /thanks: if the link ever fails, the error stays in the frame.
    const t = window.setTimeout(() => {
      const f = document.createElement("iframe");
      f.hidden = true;
      f.src = DOWNLOAD_URL;
      document.body.appendChild(f);
      count("Download Started", { place: "auto", tried_scene: triedNow() });
    }, 400);
    return () => window.clearTimeout(t);
  }, []);
}

export function Download() {
  useAutoDownload();
  const price = usePrice();
  return (
    <section className="thx" style={{ background: `url("${wallBlur(WALL)}") center / cover no-repeat, ${wallColor(WALL)}` }}>
      <div className="thx-wall" aria-hidden>
        <HeroPicture id={WALL} className="h-full w-full object-cover" />
      </div>

      <div className="thx-in site-wrap is-bleed">
        {/* KD-156: on a phone or tablet (data-handheld, lib/handheld.ts), this instead of the download. */}
        <div className="thx-main only-handheld">
          <div className="thx-head">
            <h1 className="thx-title">Kaleo Dock runs on Windows 10 and 11.</h1>
            <p className="thx-lead">This phone or tablet can&rsquo;t run it. Send yourself the link and open it on your PC: the download starts there, free for 7 days.</p>
          </div>
          <SendToPc />
        </div>
        <div className="thx-main only-pc">
          <p className="site-pill thx-pill t-label">
            <KitCheckCircle16 aria-hidden />
            Free for 7 days
          </p>
          <div className="thx-head">
            <h1 className="thx-title">
              Kaleo Dock <br className="thx-wide" />
              is downloading.
            </h1>
            <p className="thx-lead">The installer is on its way to your Downloads folder. Open it when it finishes and your 7 free days start. No card, no account.</p>
          </div>
          <div className="thx-again">
            <a href={INSTALLER_URL} download={INSTALLER_FILE} className="lw-site-btn thx-btn t-button">
              <KitDownload16 aria-hidden />
              Download again
            </a>
            <p className="t-small thx-ink-2 thx-wide">Didn&rsquo;t start? This gets it again.</p>
          </div>
          <InstallerNote active />
          <BeforeItOpens paid={false} />

          <div className="gc-surface thx-card dl-after">
            <div className="thx-key-head">
              <KitHourglass16 aria-hidden />
              <h2 className="thx-key-title">After your 7 days</h2>
              <p className="t-small thx-ink-2">Every feature until then</p>
            </div>
            <ul className="dl-days">
              <li>
                <KitCalendar16 aria-hidden />
                With 2 days left, a quiet reminder in the dock says when your trial ends, and again on the last day.
              </li>
              <li>
                <KitMonitor16 aria-hidden />
                After 7 full days (7 times 24 hours from the first start), the dock stops and your Windows taskbar comes straight back, or as soon as you leave a full-screen app.
              </li>
              <li>
                <KitKey16 aria-hidden />
                Buy a key any time to keep going. Nothing to reinstall.
              </li>
            </ul>
            <div className="dl-buy">
              <BuyButton theme="light" className="lw-site-btn t-button ta-btn">
                Buy, {price.amountText}
              </BuyButton>
              <RefundNote className="thx-ta" />
            </div>
          </div>
        </div>
        <div className="only-pc contents">
          <SmartScreen />
        </div>
      </div>

      <ThanksDock />
    </section>
  );
}
