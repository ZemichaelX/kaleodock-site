import type { Metadata } from "next";
import { PageShell } from "@/components/PageShell";
import { LAUNCHED } from "@/lib/launch";
import { IS_PRODUCTION } from "@/lib/paddle";
import { ThanksBeforeLaunch } from "./BeforeLaunch";
import { Thanks } from "./Thanks";
import { appIconMap } from "@/lib/appIcons.server";
import { IconSetProvider } from "@/lib/state";
import { socialMeta } from "@/lib/site";

// KD-183: worked out at each render, not once per server process: the share image follows the
// price of now (lib/site.ts, shareImage) when the page is renewed after the price switch.
export function generateMetadata(): Metadata {
  return {
    title: "Thanks | Kaleo Dock",
    description: "Your Kaleo Dock download and license key.",
    robots: { index: false, follow: false },
    // Phone walk (24 Dec): a card of its own when the link is shared, not home's.
    ...socialMeta("/thanks", "Your Kaleo Dock download and license key", "After checkout: the download for Windows and your license key."),
  };
}

/**
 * After the Paddle checkout (round 24, Figma 641:46780): the download starts, the key
 * shows with Copy, and the SmartScreen help. Production keeps the current page until
 * launch; previews show the new one.
 */
export default async function ThanksPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  // Round 24b: read on the server, so the first paint is already the purchase or the neutral page.
  const q = (await searchParams).txn;
  const txn = typeof q === "string" && /^txn_[a-z0-9]{26}$/.test(q) ? q : "";
  // KD tester: opened with no purchase in the URL, the page before launch said "Your payment
  // went through" to anyone. Without one it asks what the visitor is looking for.
  if (IS_PRODUCTION && !LAUNCHED) return <ThanksBeforeLaunch purchase={Boolean(txn)} />;
  return (
    <PageShell flush band={false} page="thanks">
      {/* Round 25: the dock at the bottom (DockFace) shows the real app logos. */}
      <IconSetProvider icons={appIconMap()}>
        <Thanks txn={txn} />
      </IconSetProvider>
    </PageShell>
  );
}
