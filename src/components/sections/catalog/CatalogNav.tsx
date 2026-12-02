"use client";

import { Dismiss16Regular, Search16Regular } from "@fluentui/react-icons";
import { forwardRef, useEffect, useRef } from "react";
import type { WidgetCategory } from "@/lib/widgetCatalog";

export type NavKey = WidgetCategory | "All";
export type NavItem = { key: NavKey; count: number };

/** The search field: filters by name and category as you type. Escape clears it. */
export const CatalogSearch = forwardRef<HTMLInputElement, { value: string; onChange: (v: string) => void; total: number }>(function CatalogSearch(
  { value, onChange, total },
  ref,
) {
  return (
    <div className="cat-search relative flex h-10 items-center rounded-[12px]">
      <label htmlFor="catalog-search" className="sr-only">
        Search widgets
      </label>
      <Search16Regular className="pointer-events-none absolute left-3 text-[var(--page-ink-3)]" aria-hidden />
      <input
        ref={ref}
        id="catalog-search"
        type="search"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === "Escape" && value) {
            e.preventDefault();
            e.stopPropagation();
            onChange("");
          }
        }}
        placeholder={`Search ${total} widgets`}
        autoComplete="off"
        spellCheck={false}
        aria-controls="catalog-results"
        className="h-full w-full min-w-0 rounded-[12px] bg-transparent pl-9 pr-9 text-[14px] text-[var(--page-ink)] outline-none placeholder:text-[var(--page-ink-3)]"
      />
      {value && (
        <button
          type="button"
          onClick={() => onChange("")}
          aria-label="Clear search"
          className="absolute right-1 grid h-8 w-8 place-items-center rounded-[8px] text-[var(--page-ink-2)] hover:bg-[color-mix(in_srgb,var(--page-ink)_8%,transparent)]"
        >
          <Dismiss16Regular aria-hidden />
        </button>
      )}
    </div>
  );
});

/** Desktop: a sticky list of categories with counts. */
export function CategoryRail({ items, active, onPick }: { items: NavItem[]; active: NavKey; onPick: (k: NavKey) => void }) {
  return (
    <nav aria-label="Widget categories">
      <ul className="flex flex-col gap-0.5">
        {items.map((it) => (
          <li key={it.key}>
            <button
              type="button"
              onClick={() => onPick(it.key)}
              aria-current={active === it.key ? "true" : undefined}
              data-empty={it.count === 0 || undefined}
              className="cat-rail-btn flex h-9 w-full items-center gap-2.5 rounded-[8px] px-2.5 text-left text-[13.5px]"
            >
              <span className="cat-rail-dot h-1.5 w-1.5 shrink-0 rounded-full" aria-hidden />
              <span className="flex-1 truncate">{it.key === "All" ? "All widgets" : it.key}</span>
              <span className="cat-rail-count tabular-nums text-[12px]">{it.count}</span>
            </button>
          </li>
        ))}
      </ul>
    </nav>
  );
}

/** Phones and tablets: the same list as horizontal tabs, scrolled to keep the active one in view. */
export const CategoryTabs = forwardRef<HTMLDivElement, { items: NavItem[]; active: NavKey; onPick: (k: NavKey) => void; reduced: boolean }>(function CategoryTabs(
  { items, active, onPick, reduced },
  ref,
) {
  const strip = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const s = strip.current;
    const b = s?.querySelector<HTMLElement>(`[data-key="${active}"]`);
    if (!s || !b) return;
    const left = b.offsetLeft - 16;
    const right = b.offsetLeft + b.offsetWidth + 16 - s.clientWidth;
    if (s.scrollLeft > left) s.scrollTo({ left, behavior: reduced ? "auto" : "smooth" });
    else if (s.scrollLeft < right) s.scrollTo({ left: right, behavior: reduced ? "auto" : "smooth" });
  }, [active, reduced]);
  return (
    <div ref={ref} className="cat-tabs-bar sticky top-0 z-20 -mx-4 px-4 py-2 md:-mx-[max(24px,4vw)] md:px-[max(24px,4vw)]">
      <nav aria-label="Widget categories">
        <div ref={strip} className="cat-tabs relative flex gap-1.5 overflow-x-auto overscroll-x-contain">
          {items.map((it) => (
            <button
              key={it.key}
              type="button"
              data-key={it.key}
              onClick={() => onPick(it.key)}
              aria-current={active === it.key ? "true" : undefined}
              data-empty={it.count === 0 || undefined}
              className="cat-tab flex h-9 shrink-0 items-center gap-1.5 rounded-[8px] px-3 text-[13px] font-medium"
            >
              {it.key}
              <span className="cat-rail-count tabular-nums text-[11.5px]">{it.count}</span>
            </button>
          ))}
        </div>
      </nav>
    </div>
  );
});
