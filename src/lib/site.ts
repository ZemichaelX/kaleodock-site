/**
 * The site's address and its one contact address (docs/decisions.md).
 * Every absolute URL (metadata, OG and Twitter images, the sitemap, canonical
 * links) and every mailto reads from here.
 */
export const SITE_URL = "https://kaleodock.com";
export const SUPPORT_EMAIL = "support@kaleodock.com";
export const SUPPORT_MAILTO = `mailto:${SUPPORT_EMAIL}`;

/**
 * The installer as the Set up section's download card shows it (round 11). The file
 * name comes from the real download URL when it is set; the size is the owner's to
 * fill in (not recorded anywhere yet): until then the card shows no size.
 */
export const INSTALLER_SIZE = "";
export function installerFileName(downloadUrl: string) {
  const base = downloadUrl ? decodeURIComponent(downloadUrl.split(/[?#]/)[0].split("/").pop() ?? "") : "";
  return /\.(exe|msi|msix)$/i.test(base) ? base : "Kaleo Dock Setup.exe";
}

/**
 * Open Graph and Twitter tags for a page: its own URL, title and description, and
 * the site's social image. Next replaces a parent's openGraph object instead of
 * merging it, so every page that sets its own spells the images out (round 11).
 */
export function socialMeta(path: string, title: string, description: string) {
  return {
    openGraph: {
      type: "website" as const,
      url: path,
      siteName: "Kaleo Dock",
      locale: "en_US",
      title,
      description,
      images: [{ url: "/opengraph-image.png", width: 1200, height: 630, alt: "Kaleo Dock: Windows finally feels like yours." }],
    },
    twitter: {
      card: "summary_large_image" as const,
      site: "@kaleodock",
      creator: "@kaleodock",
      title,
      description,
      images: [{ url: "/twitter-image.png", width: 1200, height: 630, alt: "Kaleo Dock: Windows finally feels like yours." }],
    },
  };
}
