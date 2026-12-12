import Link from "next/link";
import type { ReactNode } from "react";
import { PageShell } from "@/components/PageShell";
import { BLUR } from "@/lib/paintedBlur";
import { PastHeader } from "./PastHeader";
import "./docs.css";
import { SEL_GROUP } from "@/components/ui/Selected";

/* ---------- Round 25: Docs, Changelog and Roadmap (Figma 660:55931) ----------
   Built on the legal pages (PageShell's LegalPage): the same header on the pricing
   backdrop, with these three pages as its tabs, the title and the chips, then the page. */

const TABS = [
  { id: "docs", href: "/docs", label: "Docs" },
  { id: "changelog", href: "/changelog", label: "Changelog" },
  { id: "roadmap", href: "/roadmap", label: "Roadmap" },
] as const;
export type DocsTab = (typeof TABS)[number]["id"];

export type Chip = { text: string; strong?: boolean };

export function DocsPage({ tab, title, chips = [], children }: { tab: DocsTab; title: string; chips?: Chip[]; children: ReactNode }) {
  return (
    <PageShell flush page={tab}>
      <div className="doc">
        <header className="lgl-head doc-head">
          {/* eslint-disable-next-line @next/next/no-img-element -- a pre-sized WebP export with its own blur placeholder */}
          <img
            className="lgl-head-art"
            src="/painted/backdrop/pricing.webp"
            alt=""
            aria-hidden
            width={1920}
            height={1200}
            decoding="async"
            fetchPriority="high"
            draggable={false}
            style={{ backgroundImage: `url("${BLUR.pricing}")` }}
          />
          <div className="lgl-head-in site-wrap is-bleed">
            <nav aria-label="Docs, changelog and roadmap" className={`lgl-tabs ${SEL_GROUP}`}>
              {TABS.map((t) => (
                <Link key={t.id} href={t.href} className={`lgl-tab ${t.id === tab ? "is-on" : ""}`} aria-current={t.id === tab ? "page" : undefined}>
                  {t.label}
                </Link>
              ))}
            </nav>
            <h1 className="t-hero lgl-title doc-title">{title}</h1>
            {chips.length > 0 && (
              <p className="lgl-meta">
                {chips.map((c) => (
                  <span key={c.text} className={`lgl-chip ${c.strong ? "is-strong" : ""}`}>
                    {c.text}
                  </span>
                ))}
              </p>
            )}
          </div>
        </header>
        <div className="lgl-main doc-main site-wrap is-bleed">{children}</div>
        <PastHeader />
      </div>
    </PageShell>
  );
}
