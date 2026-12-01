import type { Metadata } from "next";
import Link from "next/link";
import { LostKai } from "@/components/brand/LostKai";
import { PageShell } from "@/components/PageShell";

export const metadata: Metadata = {
  title: "Page not found | Kaleo Dock",
  robots: { index: false, follow: false },
};

export default function NotFound() {
  return (
    <PageShell>
      <div className="mx-auto max-w-[560px] pt-8 md:pt-16">
        {/* Kai stands on the card's top edge, looking around for the page. */}
        <div className="relative rounded-[16px] p-6 pt-8 md:p-10 md:pt-12 [background:color-mix(in_srgb,var(--page-ink)_5%,transparent)] [box-shadow:inset_0_0_0_1px_color-mix(in_srgb,var(--page-ink)_9%,transparent)]">
          <LostKai />
          <p className="font-display text-[15px] font-medium tracking-[-0.01em] text-[var(--page-ink-3)]">404</p>
          <h1 className="mt-2 font-display text-[36px] font-medium leading-[1.05] tracking-[-0.025em] md:text-[48px]">This page isn&rsquo;t here.</h1>
          <p className="mt-3 max-w-[40ch] text-[16px] leading-[25px] text-[var(--page-ink-2)]">The link may be old, or the address has a typo. Everything else is where you left it.</p>
          <Link href="/" className="btn-primary mt-8 inline-flex h-12 items-center rounded-[12px] px-6 text-[15px] font-semibold">
            Back to the site
          </Link>
        </div>
      </div>
    </PageShell>
  );
}
