"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useId, useMemo, useRef, useState } from "react";
import type { SearchDoc } from "@/lib/docs";
import { SUPPORT_EMAIL, SUPPORT_MAILTO } from "@/lib/site";
import { Search16Regular } from "./icons";

/**
 * Round 25: Docs search (Figma 660:55994, Default and Results). It searches the index the
 * server built from the guides (docs.server.ts): titles, descriptions, headings and text.
 * Press / to focus it; arrows move through the results, Enter opens one (the first by
 * default), Escape clears the box and then leaves it. A result found under a heading opens
 * the guide at that heading.
 */

type Hit = { key: string; href: string; title: string; line: string };

const MAX = 6;

function words(q: string) {
  return q.toLowerCase().split(/[^a-z0-9+]+/).filter(Boolean);
}

function search(index: SearchDoc[], q: string): Hit[] {
  const ws = words(q);
  if (!ws.length) return [];
  const scored: (Hit & { score: number })[] = [];
  for (const d of index) {
    const all = `${d.title} ${d.description} ${d.sections.map((s) => `${s.heading} ${s.text}`).join(" ")}`.toLowerCase();
    if (!ws.every((w) => all.includes(w))) continue;
    const title = d.title.toLowerCase();
    const desc = d.description.toLowerCase();
    let score = 0;
    for (const w of ws) score += (title.includes(w) ? 10 : 0) + (desc.includes(w) ? 4 : 0);
    // The section that holds most of the words, its heading counting double.
    let best: { id: string; heading: string; s: number } | null = null;
    for (const s of d.sections) {
      if (!s.id) continue;
      const h = s.heading.toLowerCase();
      const t = s.text.toLowerCase();
      const v = ws.reduce((n, w) => n + (h.includes(w) ? 2 : 0) + (t.includes(w) ? 1 : 0), 0);
      if (v > 0 && (!best || v > best.s)) best = { id: s.id, heading: s.heading, s: v };
    }
    score += best?.s ?? 0;
    // A word in the title opens the guide at the top; otherwise at the heading that has it.
    const atTop = ws.some((w) => title.includes(w)) || !best;
    scored.push({
      key: d.slug,
      href: atTop || !best ? d.href : `${d.href}#${best.id}`,
      title: d.title,
      line: atTop || !best ? d.description : best.heading,
      score,
    });
  }
  return scored.sort((a, b) => b.score - a.score).slice(0, MAX);
}

export function DocsSearch({ index, className = "" }: { index: SearchDoc[]; className?: string }) {
  const router = useRouter();
  const [q, setQ] = useState("");
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const input = useRef<HTMLInputElement>(null);
  const box = useRef<HTMLDivElement>(null);
  const id = useId();
  const hits = useMemo(() => search(index, q), [index, q]);
  const showing = open && q.trim().length > 0;

  // "/" focuses the search from anywhere on the page, except while typing somewhere else.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "/" || e.ctrlKey || e.metaKey || e.altKey) return;
      const t = e.target as HTMLElement | null;
      if (t && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName))) return;
      e.preventDefault();
      input.current?.focus();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const go = (href: string) => {
    setOpen(false);
    setQ("");
    input.current?.blur();
    router.push(href);
  };

  const onKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      if (!hits.length) return;
      e.preventDefault();
      setOpen(true);
      setActive((a) => (a + (e.key === "ArrowDown" ? 1 : hits.length - 1)) % hits.length);
    } else if (e.key === "Enter") {
      const hit = hits[active] ?? hits[0];
      if (hit) {
        e.preventDefault();
        go(hit.href);
      }
    } else if (e.key === "Escape") {
      e.preventDefault();
      if (q) {
        setQ("");
        setActive(0);
      } else input.current?.blur();
    }
  };

  const listId = `${id}-list`;
  const optId = (i: number) => `${id}-opt-${i}`;

  return (
    <div
      ref={box}
      className={`doc-search ${showing ? "is-open" : ""} ${className}`}
      onBlur={(e) => {
        if (!box.current?.contains(e.relatedTarget as Node | null)) setOpen(false);
      }}
    >
      <label className="doc-search-field">
        <Search16Regular aria-hidden className="doc-search-icon" />
        <span className="sr-only">Search the docs</span>
        <input
          ref={input}
          type="search"
          role="combobox"
          aria-expanded={showing}
          aria-controls={listId}
          aria-autocomplete="list"
          aria-activedescendant={showing && hits[active] ? optId(active) : undefined}
          autoComplete="off"
          spellCheck={false}
          placeholder="Search the docs"
          value={q}
          onChange={(e) => {
            setQ(e.target.value);
            setActive(0);
            setOpen(true);
          }}
          onFocus={() => setOpen(true)}
          onKeyDown={onKeyDown}
          className="doc-search-input"
        />
        <kbd className="doc-search-key" aria-hidden>
          /
        </kbd>
      </label>
      <div className="doc-search-pop" hidden={!showing}>
        <ul id={listId} role="listbox" aria-label="Guides" className="doc-search-list">
          {hits.map((h, i) => (
            <li key={h.key} role="presentation">
              <Link
                id={optId(i)}
                href={h.href}
                role="option"
                aria-selected={i === active}
                tabIndex={-1}
                className={`doc-search-hit ${i === active ? "is-on" : ""}`}
                onMouseEnter={() => setActive(i)}
                onClick={() => {
                  setOpen(false);
                  setQ("");
                }}
              >
                <span className="doc-search-hit-title">{h.title}</span>
                <span className="doc-search-hit-line">{h.line}</span>
              </Link>
            </li>
          ))}
        </ul>
        {hits.length === 0 && (
          <p className="doc-search-none">
            No guide has that. Try another word, or write to <a href={SUPPORT_MAILTO}>{SUPPORT_EMAIL}</a>.
          </p>
        )}
      </div>
      <span className="sr-only" role="status" aria-live="polite">
        {showing ? (hits.length === 1 ? "1 guide found" : `${hits.length} guides found`) : ""}
      </span>
    </div>
  );
}
