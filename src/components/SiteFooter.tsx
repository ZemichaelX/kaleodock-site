import Link from "next/link";

const LINKS = [
  { href: "/terms", label: "Terms" },
  { href: "/privacy", label: "Privacy" },
  { href: "/refund", label: "Refunds" },
];

export function SiteFooter({ className = "" }: { className?: string }) {
  return (
    <footer className={`flex flex-wrap items-center justify-between gap-x-6 gap-y-3 text-[13px] text-[var(--page-ink-3)] ${className}`}>
      <span>Kaleo Dock for Windows 10 and 11. Sold through Paddle.</span>
      <nav aria-label="Legal" className="flex gap-5">
        {LINKS.map((l) => (
          <Link key={l.href} href={l.href} className="underline-offset-4 hover:text-[var(--page-ink)] hover:underline">
            {l.label}
          </Link>
        ))}
      </nav>
    </footer>
  );
}
