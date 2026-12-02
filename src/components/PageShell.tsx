import { LAUNCH_PRICE_TEXT } from "@/lib/pricing";
import Link from "next/link";
import type { CSSProperties, ReactNode } from "react";
import { FanLockup } from "@/components/brand/Fan";
import { SiteFooter } from "@/components/SiteFooter";
import { BuyButton } from "@/components/BuyButton";
import { LegalToc } from "@/components/LegalToc";
import { SCENE_BY_ID } from "@/lib/scenes";

/** Pages outside the desktop (legal, thanks) use the Focus scene's palette. */
const focus = SCENE_BY_ID.focus;
const vars = {
  "--accent": focus.accent,
  "--accent-ink": focus.accentInk,
  "--ink": focus.pageInk,
  "--ink-rgb": "27 34 32",
  "--page": focus.page,
  "--page-ink": focus.pageInk,
  "--page-ink-rgb": "27 34 32",
  "--lx": 0,
  "--ly": 1,
  "--hlx": "50%",
  "--hly": "0%",
} as CSSProperties;

export function PageShell({ children }: { children: ReactNode }) {
  return (
    <div className="experience flex min-h-screen flex-col bg-[var(--page)] text-[var(--page-ink)]" data-ink="dark" data-page-tone="light" style={vars}>
      <header className="px-4 pt-6 md:px-[max(24px,4vw)]">
        <Link href="/" aria-label="Kaleo Dock home" className="inline-flex rounded-[12px] py-1 pr-3">
          <FanLockup fontSize={23} tone="light" intro />
        </Link>
      </header>
      <main className="flex-1 px-4 pb-28 pt-10 md:px-[max(24px,4vw)] md:pt-14">{children}</main>
      <SiteFooter className="px-3 pb-28 pt-10 md:px-[max(24px,4vw)] md:pt-16" />
      <PageDock />
    </div>
  );
}

/** The site's links in a dock at the bottom, as on the home page. */
function PageDock() {
  return (
    <nav aria-label="Site" className="pointer-events-none fixed inset-x-0 bottom-3 z-50 flex justify-center px-3">
      <div className="kdock pointer-events-auto relative flex h-14 max-w-full items-center gap-1 overflow-x-auto rounded-[16px] px-2">
        {[
          { href: "/#scenes", label: "Scenes" },
          { href: "/#widgets", label: "Widgets" },
          { href: "/#pricing", label: "Pricing" },
          { href: "/#faq", label: "FAQ" },
        ].map((l) => (
          <Link key={l.href} href={l.href} className="shrink-0 rounded-[8px] px-2.5 py-2 text-[13px] font-semibold text-[var(--ink)] hover:bg-[var(--chip)]">
            {l.label}
          </Link>
        ))}
        <span className="mx-1 h-6 w-px shrink-0 bg-[var(--ink-4)]" aria-hidden />
        <BuyButton className="btn-primary inline-flex h-10 shrink-0 items-center rounded-[12px] px-3.5 text-[13px] font-semibold">Buy {LAUNCH_PRICE_TEXT}</BuyButton>
      </div>
    </nav>
  );
}

/**
 * A legal page laid out as a document: a plain-words summary, a numbered
 * body at most 70 characters wide, and a table of contents (sticky beside the
 * text on desktop, folded above it on phones).
 */
export function LegalPage({
  title,
  updated,
  intro,
  summary,
  children,
}: {
  title: string;
  updated: string;
  intro: ReactNode;
  /** In plain words, at the top. Leave out when the intro already is the short version. */
  summary?: ReactNode;
  children: ReactNode;
}) {
  return (
    <PageShell>
      <div className="mx-auto grid max-w-[1080px] gap-10 lg:grid-cols-[220px_minmax(0,1fr)] lg:gap-16">
        <LegalToc />
        <article className="legal min-w-0 max-w-[70ch]">
          <aside className="sticky-note relative mb-8 -rotate-1 p-4 text-[14px] leading-[20px] text-[#3A3112]" role="note">
            <strong className="font-semibold">Draft for review.</strong> This page was written for the owner to check before launch. It isn&rsquo;t final and
            isn&rsquo;t legal advice.
          </aside>
          <h1 className="font-display text-[40px] font-medium leading-[1.05] tracking-[-0.025em] md:text-[52px]">{title}</h1>
          <p className="mt-4 flex flex-wrap items-center gap-2 text-[13.5px] text-[var(--page-ink-2)]">
            <span className="legal-meta rounded-[8px] px-2 py-1 font-semibold text-[var(--page-ink)]">Last updated {updated}</span>
            <span className="legal-meta rounded-[8px] px-2 py-1">Draft</span>
          </p>
          <div className="legal-summary mt-7 rounded-[16px] p-5 md:p-6">
            <p className="text-[12px] font-semibold uppercase tracking-[0.08em] text-[var(--accent)]">In plain words</p>
            <div className="legal-summary-body mt-2 text-[16px] leading-[25px] text-[var(--page-ink)]">{summary ?? intro}</div>
          </div>
          {summary && <div className="legal-intro mt-7 text-[17px] leading-[27px] text-[var(--page-ink-2)]">{intro}</div>}
          <div className="legal-body">{children}</div>
        </article>
      </div>
    </PageShell>
  );
}

/** Something the owner must confirm or fill in before launch. */
export function Todo({ children }: { children: ReactNode }) {
  return (
    <mark className="todo">
      <span className="sr-only">To confirm: </span>
      {children}
    </mark>
  );
}
