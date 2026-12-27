import { priceKindAt } from "@/lib/pricing";
/**
 * The site's address and its one contact address (docs/decisions.md).
 * Every absolute URL (metadata, OG and Twitter images, the sitemap, canonical
 * links) and every mailto reads from here.
 */
export const SITE_URL = "https://kaleodock.com";
export const SUPPORT_EMAIL = "support@kaleodock.com";
export const SUPPORT_MAILTO = `mailto:${SUPPORT_EMAIL}`;

/**
 * The installer as the download card, /thanks and the guides show it. Round 25 (owner):
 * the file is KaleoDock-Setup.exe, spelled the same everywhere; the real link will match.
 * The size is the owner's to fill in (not recorded anywhere yet): until then the card
 * shows no size.
 */
export const INSTALLER_FILE = "KaleoDock-Setup.exe";
export const INSTALLER_SIZE = "";

/**
 * Open Graph and Twitter tags for a page: its own URL, title and description, and
 * the site's social image. Next replaces a parent's openGraph object instead of
 * merging it, so every page that sets its own spells the images out (round 11).
 */
/**
 * The share image (Open Graph and X): it says the price, so it follows the price of now
 * (src/lib/pricing.ts): public/og/launch.png, then public/og/regular.png from the switch on. Pages
 * are regenerated every 30 minutes (src/app/layout.tsx), so the image follows within the hour.
 */
function shareImage() {
  const kind = priceKindAt(Date.now());
  return { url: `/og/${kind}.png`, width: 1200, height: 630, alt: "Kaleo Dock: Windows finally feels like yours." };
}

export function socialMeta(path: string, title: string, description: string) {
  return {
    openGraph: {
      type: "website" as const,
      url: path,
      siteName: "Kaleo Dock",
      locale: "en_US",
      title,
      description,
      images: [shareImage()],
    },
    twitter: {
      card: "summary_large_image" as const,
      site: "@kaleodock",
      creator: "@kaleodock",
      title,
      description,
      images: [shareImage()],
    },
  };
}

/**
 * The dates at the top of Terms and Privacy: the day each page's current wording went live (both
 * promise to update it). Each page has its own (orchestrator, 26 Dec, KD-467): set a page's date to
 * the merge day whenever its text changes, and leave the other's.
 */
export const TERMS_UPDATED = "24 December 2026";
/** KD-467 changes Privacy's "This website" line: set this to the day #56 merges, as its last commit. */
export const PRIVACY_UPDATED = "27 December 2026";
