/**
 * Kaleo Dock's social accounts: the one list the site reads (footer, and any
 * metadata that names an account). List only accounts that exist
 * (docs/decisions.md), in the owner's order. Each icon lives in public/social/;
 * single-colour ones have an -on-dark version for the dark footer.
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

export const SOCIALS: Social[] = [
  { name: "Instagram", handle: "@kaleodock", url: "https://instagram.com/kaleodock", icon: "/social/instagram.svg" },
  { name: "Threads", handle: "@kaleodock", url: "https://threads.net/@kaleodock", icon: "/social/threads.svg", iconOnDark: "/social/threads-on-dark.svg" },
  { name: "X", handle: "@kaleodock", url: "https://x.com/kaleodock", icon: "/social/x.svg", iconOnDark: "/social/x-on-dark.svg" },
  { name: "TikTok", handle: "@kaleodock", url: "https://tiktok.com/@kaleodock", icon: "/social/tiktok.svg", iconOnDark: "/social/tiktok-on-dark.svg" },
  { name: "YouTube", handle: "@kaleodock", url: "https://www.youtube.com/@kaleodock", icon: "/social/youtube.svg" },
];

/**
 * The footer's row of marks (round 16, Figma 433:25354), in the Figma order:
 * X, Instagram, Threads, TikTok, YouTube, all from SOCIALS above.
 */
export type FooterSocial = { name: "X" | "Instagram" | "Threads" | "TikTok" | "YouTube"; url: string };

export const FOOTER_HANDLE = "@kaleodock";

const FOOTER_ORDER: FooterSocial["name"][] = ["X", "Instagram", "Threads", "TikTok", "YouTube"];

export const FOOTER_SOCIALS: FooterSocial[] = FOOTER_ORDER.flatMap((name) => {
  const url = SOCIALS.find((s) => s.name === name)?.url;
  return url ? [{ name, url }] : [];
});
