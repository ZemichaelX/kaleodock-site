import Link from "next/link";
import { FanLockup } from "@/components/brand/Fan";
import { FOOTER_HANDLE, FOOTER_SOCIALS } from "@/lib/socials";
import { SocialMark } from "@/components/SocialMarks";
import { SUPPORT_EMAIL, SUPPORT_MAILTO } from "@/lib/site";

/*
 * The footer (round 14, Figma 235:693 / 235:846): the brand and link columns on
 * the dark page base, under the closing band (ClosingBand.tsx), which pages put
 * right above it. Kai never appears here (docs/brand.md).
 *
 * The footer owns its spacing (32 px sides at 1440, 16 on phones, as in Figma);
 * `className` is kept for callers that still pass container classes, and the
 * round 14 rules in globals.css set the padding over them.
 */

type FooterLink = { href: string; label: string; external?: boolean };

const COLUMNS: { title: string; links: FooterLink[] }[] = [
  {
    title: "Product",
    links: [
      { href: "/#scenes", label: "Scenes" },
      { href: "/#everyday", label: "Everyday tools" },
      { href: "/widgets", label: "Widgets" },
      { href: "/wallpapers", label: "Wallpapers" },
      { href: "/#styles", label: "Glass styles" },
      { href: "/#pricing", label: "Pricing" },
    ],
  },
  {
    title: "Support",
    links: [
      { href: "/#faq", label: "FAQ" },
      { href: "/#setup", label: "Set up in a minute" },
      { href: SUPPORT_MAILTO, label: SUPPORT_EMAIL, external: true },
    ],
  },
  {
    title: "Legal",
    links: [
      { href: "/terms", label: "Terms" },
      { href: "/privacy", label: "Privacy" },
      { href: "/refund", label: "Refunds" },
    ],
  },
];

export function SiteFooter({ className = "" }: { className?: string }) {
  return (
    <footer className={`site-footer kd-foot ${className}`}>
      <div className="kd-foot-in">
        <div className="kd-foot-grid">
          <div className="kd-foot-brand">
            <Link href="/" aria-label="Kaleo Dock home" className="kd-foot-lockup inline-flex">
              <FanLockup fontSize={26} tone="dark" className="max-md:hidden" />
              <FanLockup fontSize={18} tone="dark" className="md:hidden" />
            </Link>
            <p className="kd-foot-blurb t-body">A dock, a live Island and Scenes that change the whole desk with one key.</p>
          </div>
          {COLUMNS.map((c) => (
            <nav key={c.title} aria-label={c.title} className="kd-foot-col">
              <h2 className="kd-foot-head">{c.title}</h2>
              <ul>
                {c.links.map((l) => (
                  <li key={l.href}>
                    {l.external ? (
                      <a href={l.href} className="kd-foot-link">
                        {l.label}
                      </a>
                    ) : (
                      <Link href={l.href} className="kd-foot-link">
                        {l.label}
                      </Link>
                    )}
                  </li>
                ))}
              </ul>
            </nav>
          ))}
          {/* Round 16 (Figma 433:25375 / 433:25354): the handle once, then one row of mono marks. */}
          <nav aria-label="Social" className="kd-foot-col kd-foot-social">
            <h2 className="kd-foot-head">Social</h2>
            <p className="kd-foot-handle">{FOOTER_HANDLE}</p>
            <ul className="kd-foot-marks">
              {FOOTER_SOCIALS.map((s) => (
                <li key={s.name}>
                  <a href={s.url} rel="me noopener" target="_blank" className="kd-foot-mark" aria-label={`Kaleo Dock on ${s.name} (opens in a new tab)`} title={s.name}>
                    <SocialMark name={s.name} />
                  </a>
                </li>
              ))}
            </ul>
          </nav>
        </div>

        <div className="kd-foot-base">
          <span>&copy; 2026 Kaleo Dock. Sold through Paddle.</span>
          <span>Made for Windows 10 and 11</span>
          <span>Logos are trademarks of their owners.</span>
        </div>
      </div>
    </footer>
  );
}
