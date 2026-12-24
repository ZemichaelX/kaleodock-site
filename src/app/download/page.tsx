import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { PageShell } from "@/components/PageShell";
import { LAUNCHED } from "@/lib/launch";
import { IS_PRODUCTION } from "@/lib/paddle";
import { appIconMap } from "@/lib/appIcons.server";
import { IconSetProvider } from "@/lib/state";
import { socialMeta } from "@/lib/site";
import { Download } from "./Download";

// Phone walk (24 Dec): the page phones send to a PC, so a shared link gets a card of its own, not home's.
const TITLE = "Download Kaleo Dock for Windows";
const DESCRIPTION = "Free for 7 days, every feature, no card. Windows 10 and 11.";

// KD-183: worked out at each render, not once per server process: the share image follows the
// price of now (lib/site.ts, shareImage) when the page is renewed after the price switch.
export function generateMetadata(): Metadata {
  return {
    title: "Download | Kaleo Dock",
    description: "Kaleo Dock is downloading. Free for 7 days, every feature, no card.",
    robots: { index: false, follow: false },
    ...socialMeta("/download", TITLE, DESCRIPTION),
  };
}

/**
 * Round 31 (owner, Figma "Downloaded the trial" 687:63205, 390: 687:63422): where every
 * Download free button leads. The installer starts, the 7 free days are explained, Buy is one
 * click away, and the SmartScreen help sits beside it. Production sends visitors home until
 * launch (there is nothing to download yet); previews show the page.
 */
export default function DownloadPage() {
  if (IS_PRODUCTION && !LAUNCHED) redirect("/");
  return (
    <PageShell flush band={false} page="download">
      <IconSetProvider icons={appIconMap()}>
        <Download />
      </IconSetProvider>
    </PageShell>
  );
}
