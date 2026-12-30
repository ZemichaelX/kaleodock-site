"use client";

import { count } from "@/lib/count";
import { KitShare16 } from "@/components/icons/kitset/KitShare16";
import { useEffect, useRef, useState } from "react";
import { SITE_URL } from "@/lib/site";

/**
 * KD-156 (24 Dec): on a phone or tablet, the one way on. The share sheet (navigator.share) sends
 * the download page's link wherever the visitor likes (mail, a chat with themselves, a note);
 * without a share sheet the link is copied. No email field: we don't ask for an address here.
 */
export function SendToPc({ className = "" }: { className?: string }) {
  const url = `${SITE_URL}/download`;
  const [said, setSaid] = useState("");
  const reset = useRef(0);
  useEffect(() => () => window.clearTimeout(reset.current), []);
  const say = (s: string) => {
    setSaid(s);
    window.clearTimeout(reset.current);
    reset.current = window.setTimeout(() => setSaid(""), 2500);
  };
  const send = async () => {
    const data = { title: "Kaleo Dock", text: "Kaleo Dock for Windows 10 and 11. Open this on your PC:", url };
    if (typeof navigator.share === "function") {
      try {
        await navigator.share(data);
        count("PC Link Sent");
        return;
      } catch (err) {
        // Closed by the visitor: nothing to say. Anything else falls through to copying.
        if (err instanceof DOMException && err.name === "AbortError") return;
      }
    }
    try {
      await navigator.clipboard.writeText(url);
      count("PC Link Sent");
      say("Link copied. Paste it to yourself and open it on your PC.");
    } catch {
      say(`Open ${url.replace("https://", "")} on your PC.`);
    }
  };
  return (
    <div className={`send-pc ${className}`}>
      <button type="button" className="lw-site-btn thx-btn t-button" onClick={send}>
        <KitShare16 aria-hidden />
        Send the link to your PC
      </button>
      <p className="t-small thx-ink-2" role="status" aria-live="polite">
        {said || <span className="send-pc-url">{url.replace("https://", "")}</span>}
      </p>
    </div>
  );
}
