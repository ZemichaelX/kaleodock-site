import type { Metadata } from "next";
import { PageShell } from "@/components/PageShell";
import { LAUNCHED } from "@/lib/launch";
import { IS_PRODUCTION } from "@/lib/paddle";
import { ThanksBeforeLaunch } from "./BeforeLaunch";
import { Thanks } from "./Thanks";

export const metadata: Metadata = {
  title: "Thanks | Kaleo Dock",
  description: "Your Kaleo Dock download and license key.",
  robots: { index: false, follow: false },
};

/**
 * After the Paddle checkout (round 24, Figma 641:46780): the download starts, the key
 * shows with Copy, and the SmartScreen help. Production keeps the current page until
 * launch; previews show the new one.
 */
export default function ThanksPage() {
  if (IS_PRODUCTION && !LAUNCHED) return <ThanksBeforeLaunch />;
  return (
    <PageShell flush band={false} page="thanks">
      <Thanks />
    </PageShell>
  );
}
