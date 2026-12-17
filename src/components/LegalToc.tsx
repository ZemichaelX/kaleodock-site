"use client";

import { KitChevronDown16 } from "@/components/icons/kitset/KitChevronDown16";
import { useEffect, useState } from "react";

export type TocItem = { id: string; text: string };

/**
 * Table of contents for a legal page (round 14, Figma "Legal"). The sections
 * come from the server, so the list is in the first HTML: a sticky card beside
 * the text from 1024 px, a folded "On this page" row above it on phones. The
 * section being read is highlighted.
 */
export function LegalToc({ items }: { items: TocItem[] }) {
  const [active, setActive] = useState(items[0]?.id ?? "");

  useEffect(() => {
    const hs = items.map((it) => document.getElementById(it.id)).filter((h): h is HTMLElement => Boolean(h));
    const io = new IntersectionObserver(
      (entries) => {
        const vis = entries.filter((e) => e.isIntersecting).sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top);
        if (vis[0]) setActive((vis[0].target as HTMLElement).id);
      },
      { rootMargin: "0px 0px -70% 0px" },
    );
    hs.forEach((h) => io.observe(h));
    return () => io.disconnect();
  }, [items]);

  const list = (
    <ol className="lgl-toc-list">
      {items.map((it, i) => (
        <li key={it.id}>
          <a href={`#${it.id}`} className={`lgl-toc-link ${active === it.id ? "is-on" : ""}`} aria-current={active === it.id ? "location" : undefined}>
            <span className="lgl-toc-n">{i + 1}</span>
            <span>{it.text}</span>
          </a>
        </li>
      ))}
    </ol>
  );

  return (
    <nav aria-label="On this page" className="lgl-toc">
      <div className="lgl-toc-card">
        <p className="lgl-toc-head">On this page</p>
        {list}
      </div>
      <details
        className="lgl-toc-fold"
        onClick={(e) => {
          // Picking a section folds the list again.
          if ((e.target as HTMLElement).closest("a")) e.currentTarget.open = false;
        }}
      >
        <summary>
          <span className="lgl-toc-fold-title">
            On this page <span className="lgl-toc-fold-count">{items.length} sections</span>
          </span>
          <KitChevronDown16 className="lgl-toc-chevron" aria-hidden />
        </summary>
        {list}
      </details>
    </nav>
  );
}
