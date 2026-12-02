"use client";

import { ChevronDown16Regular } from "@fluentui/react-icons";
import { useEffect, useState } from "react";

type Item = { id: string; n: number; text: string };

function slug(t: string) {
  return t
    .toLowerCase()
    .replace(/[’']/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

/**
 * Table of contents for a legal page, built from its section headings:
 * sticky beside the text on desktop, a folded list on phones. The section
 * being read is highlighted.
 */
export function LegalToc() {
  const [items, setItems] = useState<Item[]>([]);
  const [active, setActive] = useState("");

  useEffect(() => {
    const hs = [...document.querySelectorAll<HTMLHeadingElement>(".legal-body h2")];
    const list = hs.map((h, i) => {
      const text = h.textContent ?? "";
      if (!h.id) h.id = slug(text);
      return { id: h.id, n: i + 1, text };
    });
    // After paint: the headings are in the server HTML, the list fills in once mounted.
    const raf = requestAnimationFrame(() => setItems(list));
    const io = new IntersectionObserver(
      (entries) => {
        const vis = entries.filter((e) => e.isIntersecting).sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top);
        if (vis[0]) setActive((vis[0].target as HTMLElement).id);
      },
      { rootMargin: "0px 0px -70% 0px" },
    );
    hs.forEach((h) => io.observe(h));
    return () => {
      cancelAnimationFrame(raf);
      io.disconnect();
    };
  }, []);

  const list = (
    <ol className="space-y-0.5">
      {items.map((it) => (
        <li key={it.id}>
          <a
            href={`#${it.id}`}
            className={`legal-toc-link flex gap-2.5 rounded-[8px] px-2.5 py-1.5 text-[13.5px] leading-[19px] ${active === it.id ? "is-on" : ""}`}
          >
            <span className="w-4 shrink-0 text-right tabular-nums text-[var(--page-ink-3)]">{it.n}</span>
            <span>{it.text}</span>
          </a>
        </li>
      ))}
    </ol>
  );

  return (
    <nav aria-label="On this page" className="lg:sticky lg:top-8 lg:self-start lg:pt-[92px]">
      <p className="hidden px-2.5 pb-2 text-[11.5px] font-semibold uppercase tracking-[0.08em] text-[var(--page-ink-3)] lg:block">On this page</p>
      <div className="hidden lg:block">{list}</div>
      <details className="legal-toc-mobile rounded-[12px] lg:hidden">
        <summary className="flex cursor-pointer list-none items-center justify-between px-4 py-3 text-[14px] font-semibold">
          On this page <ChevronDown16Regular className="legal-toc-chevron" />
        </summary>
        <div className="px-1.5 pb-2">{list}</div>
      </details>
    </nav>
  );
}
