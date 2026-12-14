"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import type { GuideSummary } from "@/lib/docs";
import { ChevronDown16Regular, DocIcon } from "./icons";

/**
 * Round 25: the guide's table of contents (Figma "Docs nav item" 660:55969, 661:57470 at 1440,
 * 661:56929 at 390). Every guide is a row; the open guide lists its headings under it, and the
 * heading being read is marked. A card beside the guide from 1024 px, a folded "Guide" row
 * above it on phones. Both are in the first HTML; only the marked heading needs the browser.
 */
type NavGuide = Pick<GuideSummary, "slug" | "href" | "title" | "icon" | "headings">;

export function DocsNav({ guides, current }: { guides: NavGuide[]; current: string }) {
  const open = guides.find((g) => g.slug === current);
  const [active, setActive] = useState(open?.headings[0]?.id ?? "");

  useEffect(() => {
    const hs = (open?.headings ?? []).map((h) => document.getElementById(h.id)).filter((h): h is HTMLElement => Boolean(h));
    const io = new IntersectionObserver(
      (entries) => {
        const vis = entries.filter((e) => e.isIntersecting).sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top);
        if (vis[0]) setActive((vis[0].target as HTMLElement).id);
      },
      { rootMargin: "0px 0px -70% 0px" },
    );
    hs.forEach((h) => io.observe(h));
    return () => io.disconnect();
  }, [open]);

  const list = (fold: boolean) => (
    <ul className="doc-nav-list">
      {guides.map((g) => {
        const on = g.slug === current;
        return (
          <li key={g.slug}>
            <Link href={g.href} className={`doc-nav-item is-guide ${on ? "is-on" : ""}`} aria-current={on ? "page" : undefined}>
              <DocIcon name={g.icon} className="doc-nav-icon" />
              <span>{g.title}</span>
            </Link>
            {on && g.headings.length > 0 && (
              <ul className="doc-nav-sub" aria-label={`In ${g.title}`}>
                {g.headings.map((h) => (
                  <li key={h.id}>
                    <a
                      href={`#${h.id}`}
                      className={`doc-nav-item is-section ${active === h.id ? "is-on" : ""}`}
                      aria-current={active === h.id ? "location" : undefined}
                      onClick={(e) => {
                        if (fold) (e.currentTarget.closest("details") as HTMLDetailsElement | null)?.removeAttribute("open");
                      }}
                    >
                      {h.text}
                    </a>
                  </li>
                ))}
              </ul>
            )}
          </li>
        );
      })}
    </ul>
  );

  return (
    <nav aria-label="Guides" className="doc-nav">
      <div className="doc-nav-card">
        <p className="doc-nav-head">Guides</p>
        {list(false)}
      </div>
      <details className="doc-nav-fold">
        <summary>
          <span className="doc-nav-fold-title">
            Guide <span className="doc-nav-fold-name">{open?.title}</span>
          </span>
          <ChevronDown16Regular className="doc-nav-chevron" aria-hidden />
        </summary>
        {list(true)}
      </details>
    </nav>
  );
}
