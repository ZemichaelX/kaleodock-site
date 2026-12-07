import { PriceChip } from "@/components/PriceChip";
import { PRICE_LINE } from "@/lib/pricing";
import { LaunchSignup } from "@/components/LaunchSignup";
import { LAUNCHED } from "@/lib/launch";
import Link from "next/link";
import { FanLockup } from "@/components/brand/Fan";
import { BuyButton, TrialButton } from "@/components/BuyButton";
import { SOCIALS } from "@/lib/socials";
import { SUPPORT_EMAIL, SUPPORT_MAILTO } from "@/lib/site";

/*
 * The footer: a dark base under a glass panel tinted with the Scene's accent.
 * The Fan lockup leads; Kai never appears here (docs/brand.md).
 */

const COLUMNS: { title: string; links: { href: string; label: string; external?: boolean }[] }[] = [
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

const HEAD = "text-[11.5px] font-semibold uppercase tracking-[0.1em] text-[rgb(244_241_234/0.5)]";
const LINK = "text-[14.5px] text-[rgb(244_241_234/0.78)] transition-colors hover:text-[#F4F1EA]";

export function SiteFooter({ className = "" }: { className?: string }) {
  return (
    <footer className={`site-footer relative overflow-hidden ${className}`}>
      <div className="footer-panel relative mx-auto max-w-none rounded-[16px] p-5 md:p-10">
        {/* Final call to action */}
        <div className="flex flex-col gap-5 border-b border-[rgb(244_241_234/0.1)] pb-8 md:flex-row md:items-center md:justify-between md:pb-10">
          <div>
            <p className="font-display text-[28px] font-medium leading-[1.05] tracking-[-0.02em] text-[#F4F1EA] md:text-[40px]">{LAUNCHED ? "Try it free for 7 days." : "Be there at launch."}</p>
            <p className="mt-2 max-w-[34em] text-[15px] leading-[23px] text-[rgb(244_241_234/0.7)]">
              {LAUNCHED ? "Every feature, no account." : "Every feature free for 7 days, no account."} {PRICE_LINE}.
            </p>
          </div>
          {LAUNCHED ? (
          <div className="flex flex-wrap gap-2">
            <TrialButton className="footer-btn-primary inline-flex h-11 items-center rounded-[12px] px-5 text-[14.5px] font-semibold">Download free trial</TrialButton>
            <BuyButton theme="dark" className="footer-btn-ghost inline-flex h-11 items-center gap-2 rounded-[12px] pl-5 pr-2 text-[14.5px] font-semibold">
              Buy Kaleo Dock <PriceChip className="bg-[rgb(244_241_234/0.12)]" />
            </BuyButton>
          </div>
          ) : (
            <LaunchSignup source="footer" surface="footer" className="md:max-w-[440px] md:shrink-0" />
          )}
        </div>

        <div className="mt-8 grid gap-10 md:mt-10 md:grid-cols-[minmax(0,1.5fr)_repeat(4,minmax(0,1fr))] md:gap-8">
          <div>
            <Link href="/" aria-label="Kaleo Dock home" className="inline-flex">
              <FanLockup fontSize={30} tone="dark" />
            </Link>
            <p className="mt-4 max-w-[26em] text-[14.5px] leading-[22px] text-[rgb(244_241_234/0.7)]">
              A dock, a live Island and Scenes that change the whole desk with one key.
            </p>
          </div>
          {COLUMNS.map((c) => (
            <nav key={c.title} aria-label={c.title}>
              <h2 className={HEAD}>{c.title}</h2>
              <ul className="mt-3.5 space-y-2.5">
                {c.links.map((l) => (
                  <li key={l.href}>
                    {l.external ? (
                      <a href={l.href} className={`${LINK} break-all`}>
                        {l.label}
                      </a>
                    ) : (
                      <Link href={l.href} className={LINK}>
                        {l.label}
                      </Link>
                    )}
                  </li>
                ))}
              </ul>
            </nav>
          ))}
          {/* Only accounts that exist, from the one list in lib/socials.ts. */}
          {SOCIALS.length > 0 && (
            <nav aria-label="Social">
              <h2 className={HEAD}>Social</h2>
              <ul className="mt-3.5 space-y-2.5">
                {SOCIALS.map((s) => (
                  <li key={s.url}>
                    <a href={s.url} className={`${LINK} inline-flex items-center gap-2`} rel="me noopener" target="_blank">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={s.iconOnDark ?? s.icon} alt="" width={16} height={16} className="h-4 w-4" />
                      <span>
                        {s.name} <span className="text-[rgb(244_241_234/0.5)]">{s.handle}</span>
                      </span>
                    </a>
                  </li>
                ))}
              </ul>
            </nav>
          )}
        </div>

        <div className="mt-10 flex flex-wrap items-center justify-between gap-x-6 gap-y-2 border-t border-[rgb(244_241_234/0.1)] pt-6 text-[12.5px] text-[rgb(244_241_234/0.5)]">
          <span>&copy; 2026 Kaleo Dock · Sold through Paddle</span>
          <span className="flex items-center gap-2">
            <svg width="12" height="12" viewBox="0 0 12 12" aria-hidden>
              <rect x="0" y="0" width="5.5" height="5.5" rx="1" fill="currentColor" />
              <rect x="6.5" y="0" width="5.5" height="5.5" rx="1" fill="currentColor" />
              <rect x="0" y="6.5" width="5.5" height="5.5" rx="1" fill="currentColor" />
              <rect x="6.5" y="6.5" width="5.5" height="5.5" rx="1" fill="currentColor" />
            </svg>
            Made for Windows 10 and 11
          </span>
          <span>Logos are trademarks of their owners.</span>
        </div>
      </div>
    </footer>
  );
}
