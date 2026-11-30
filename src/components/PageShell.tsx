import Link from "next/link";
import type { CSSProperties, ReactNode } from "react";
import { KaleoMark } from "@/components/icons";
import { SiteFooter } from "@/components/SiteFooter";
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
} as CSSProperties;

export function PageShell({ children }: { children: ReactNode }) {
  return (
    <div className="experience flex min-h-screen flex-col bg-[var(--page)] text-[var(--page-ink)]" data-ink="dark" style={vars}>
      <header className="px-4 pt-6 md:px-[max(24px,4vw)]">
        <Link href="/" className="inline-flex items-center gap-2.5 rounded-full py-1 pr-3 text-[15px] font-semibold">
          <KaleoMark size={26} />
          Kaleo Dock
        </Link>
      </header>
      <main className="flex-1 px-4 pb-16 pt-10 md:px-[max(24px,4vw)] md:pt-16">{children}</main>
      <div className="px-4 pb-8 md:px-[max(24px,4vw)]">
        <SiteFooter className="border-t border-[var(--page-line)] pt-6" />
      </div>
    </div>
  );
}

/** A legal page: draft note, title, date, then plain-language sections. */
export function LegalPage({ title, updated, intro, children }: { title: string; updated: string; intro: ReactNode; children: ReactNode }) {
  return (
    <PageShell>
      <article className="legal mx-auto max-w-[680px]">
        <aside className="sticky-note relative mb-10 -rotate-1 p-5 text-[14.5px] leading-[21px] text-[#3A3112]" role="note">
          <strong className="font-semibold">Draft for review.</strong> This page was written for the owner to check before launch. It isn&rsquo;t final and
          isn&rsquo;t legal advice. Highlighted parts still need a decision.
        </aside>
        <h1 className="font-display text-[40px] font-medium leading-[1.05] tracking-[-0.025em] md:text-[56px]">{title}</h1>
        <p className="mt-3 text-[14px] text-[var(--page-ink-3)]">Draft, last updated {updated}</p>
        <div className="mt-8 text-[17px] leading-[27px] text-[var(--page-ink-2)]">{intro}</div>
        {children}
      </article>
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
