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
