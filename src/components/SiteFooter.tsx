import Link from "next/link";
import { FanLockup } from "@/components/brand/Fan";

const PRODUCT = [
  { href: "/#scenes", label: "Scenes" },
  { href: "/#island", label: "Island" },
  { href: "/#widgets", label: "Widgets" },
  { href: "/#styles", label: "Styles" },
  { href: "/#pricing", label: "Pricing" },
  { href: "/#faq", label: "FAQ" },
];

const LEGAL = [
  { href: "/terms", label: "Terms" },
  { href: "/privacy", label: "Privacy" },
  { href: "/refund", label: "Refunds" },
];

const SOCIAL = [
  { href: "https://x.com/kaleodock", label: "X", icon: "x", dark: "x-on-dark" },
  { href: "https://www.instagram.com/kaleodock", label: "Instagram", icon: "instagram", dark: "instagram" },
  { href: "https://www.tiktok.com/@kaleodock", label: "TikTok", icon: "tiktok", dark: "tiktok-on-dark" },
];

const HEAD = "text-[12px] font-semibold uppercase tracking-[0.08em] text-[var(--page-ink-3)]";
const LINK = "text-[14.5px] text-[var(--page-ink-2)] transition-colors hover:text-[var(--page-ink)]";

export function SiteFooter({ className = "" }: { className?: string }) {
  return (
    <footer className={`site-footer text-[var(--page-ink)] ${className}`}>
      <div className="grid gap-10 md:grid-cols-[minmax(0,1.4fr)_repeat(3,minmax(0,1fr))]">
        <div>
          <Link href="/" aria-label="Kaleo Dock home" className="inline-flex">
            {/* The page can be light or dark (it follows the Scene): one lockup for each. */}
            <FanLockup fontSize={23} tone="light" className="tone-light" />
            <FanLockup fontSize={23} tone="dark" className="tone-dark" />
          </Link>
          <p className="mt-3 max-w-[24em] text-[14.5px] leading-[22px] text-[var(--page-ink-2)]">
            Windows finally feels like yours. For Windows 10 and 11. Sold through Paddle.
          </p>
        </div>
        <nav aria-label="Product">
          <h2 className={HEAD}>Product</h2>
          <ul className="mt-3 space-y-2">
            {PRODUCT.map((l) => (
              <li key={l.href}>
                <Link href={l.href} className={LINK}>
                  {l.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
        <nav aria-label="Legal">
          <h2 className={HEAD}>Legal</h2>
          <ul className="mt-3 space-y-2">
            {LEGAL.map((l) => (
              <li key={l.href}>
                <Link href={l.href} className={LINK}>
                  {l.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
        <div>
          <h2 className={HEAD}>Contact</h2>
          <ul className="mt-3 space-y-2">
            <li>
              <a href="mailto:hello@kaleodock.com" className={LINK}>
                hello@kaleodock.com
              </a>
            </li>
            {SOCIAL.map((s) => (
              <li key={s.label}>
                <a href={s.href} className={`${LINK} inline-flex items-center gap-2`} rel="me noopener" target="_blank">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={`/social/${s.icon}.svg`} alt="" width={16} height={16} className="social-on-light h-4 w-4" />
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={`/social/${s.dark}.svg`} alt="" width={16} height={16} className="social-on-dark h-4 w-4" />
                  <span>
                    {s.label} <span className="text-[var(--page-ink-3)]">@kaleodock</span>
                  </span>
                </a>
              </li>
            ))}
          </ul>
        </div>
      </div>
      <div className="mt-12 flex flex-wrap justify-between gap-3 border-t border-[var(--page-line)] pt-6 text-[12.5px] text-[var(--page-ink-3)]">
        <span>&copy; 2026 Kaleo Dock</span>
        <span>Logos are trademarks of their owners.</span>
      </div>
    </footer>
  );
}
