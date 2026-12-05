import { BackToTop } from "@/components/BackToTop";
import type { CSSProperties, ReactNode } from "react";
import { SiteFooter } from "@/components/SiteFooter";
import { TopNav } from "@/components/TopNav";
import { LegalToc } from "@/components/LegalToc";
import { SCENE_BY_ID } from "@/lib/scenes";

/** Pages outside the desktop (legal, thanks) use the Focus scene's palette. */
const focus = SCENE_BY_ID.focus;
const vars = {
  "--accent": focus.accent,
  "--accent-ink": focus.accentInk,
  "--ink": focus.pageInk,
  "--ink-rgb": "27 34 32",
  "--dg-bright": 1.25,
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
      <TopNav />
      <main className="site-wrap is-bleed flex-1 pb-20 pt-[104px] md:pt-[120px]">{children}</main>
      <SiteFooter className="site-wrap is-bleed pb-12 pt-10 md:pt-16" />
      <BackToTop />
    </div>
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
      <div className="grid max-w-[1080px] gap-10 lg:grid-cols-[220px_minmax(0,1fr)] lg:gap-16">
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
            <p className="text-[12px] font-semibold uppercase tracking-[0.08em] text-[color-mix(in_srgb,var(--accent)_70%,var(--page-ink))]">In plain words</p>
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
