"use client";

import { Dismiss16Regular, Search16Regular } from "@fluentui/react-icons";
import { forwardRef } from "react";

/** The search field: filters by name, category and keyword tags as you type. Escape clears it. */
export const CatalogSearch = forwardRef<HTMLInputElement, { value: string; onChange: (v: string) => void; total: number }>(function CatalogSearch(
  { value, onChange, total },
  ref,
) {
  return (
    <div className="cat-search relative flex h-10 items-center rounded-[12px]">
      <label htmlFor="catalog-search" className="sr-only">
        Search widgets by name, category or what they do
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
        placeholder={`Search ${total} widgets: crypto, GitHub`}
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
