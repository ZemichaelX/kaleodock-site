/**
 * Kaleo Dock's social accounts: the one list the site reads (footer, and any
 * metadata that names an account). List only accounts that exist
 * (docs/decisions.md). To add one, add a row here with its icon in
 * public/social/ (x.svg and x-on-dark.svg, tiktok.svg and tiktok-on-dark.svg
 * are already there), for example:
 *   { name: "X", handle: "@kaleodock", url: "https://x.com/kaleodock", icon: "/social/x.svg", iconOnDark: "/social/x-on-dark.svg" },
 *   { name: "TikTok", handle: "@kaleodock", url: "https://www.tiktok.com/@kaleodock", icon: "/social/tiktok.svg", iconOnDark: "/social/tiktok-on-dark.svg" },
 */
export type Social = {
  name: string;
  handle: string;
  url: string;
  /** Icon for light backgrounds (also used on dark ones when there is no iconOnDark). */
  icon: string;
  /** A light version of a single-colour icon, for dark backgrounds. */
  iconOnDark?: string;
};

export const SOCIALS: Social[] = [{ name: "Instagram", handle: "@kaleodock", url: "https://www.instagram.com/kaleodock", icon: "/social/instagram.svg" }];
