"use client";

import { ArrowRight16Regular } from "@fluentui/react-icons";
import Link from "next/link";
import { useEffect, useState, type CSSProperties } from "react";
import { MiniBody, MiniIcon } from "@/components/sections/CatalogMini";
import { CatalogTile } from "@/components/sections/catalog/CatalogTile";
import { LiveScope } from "@/components/sections/catalog/LiveScope";
import { CATALOG_CATEGORIES, CATALOG_LAUNCH, CATALOG_TOTAL, LANDING_FEATURED, NOT_AFFILIATED, WIDGET_CATALOG, type CatalogWidget } from "@/lib/widgetCatalog";

/**
 * The landing page's slice of the catalogue: one featured row at real shapes
 * (Builders first), then a fan of tiles leading to /widgets. Eight previews
 * and five static cards, nothing more: the full catalogue lives on its own page.
 */
export function FeaturedRow({ className = "mt-16 md:mt-20" }: { className?: string }) {
  const [open, setOpen] = useState<string | null>(null);

  // A tapped preview keeps its note open until a tap lands elsewhere.
  useEffect(() => {
    if (!open) return;
    const close = (e: PointerEvent) => {
      if (!(e.target as Element | null)?.closest?.(".cat-tile")) setOpen(null);
    };
    window.addEventListener("pointerdown", close);
    return () => window.removeEventListener("pointerdown", close);
  }, [open]);

  return (
    <div className={className} data-catalog data-featured-row>
      <div className="mb-6 flex flex-wrap items-end justify-between gap-x-8 gap-y-2">
        <div className="max-w-[62ch]">
          <h3 className="font-display text-[24px] font-medium leading-[1.15] tracking-[-0.02em] text-[var(--page-ink)] md:text-[30px]">New: widgets for builders</h3>
          <p className="mt-2 text-[14.5px] leading-[22px] text-[var(--page-ink-2)]">
            Your GitHub, deploys, local servers, Docker and Claude Code usage, next to your apps. Revenue, tickets and the rest are on the way.
          </p>
        </div>
        <Link href="/widgets#builders" className="kd-link-arrow flex h-10 items-center gap-1.5 rounded-[12px] text-[14px] font-semibold text-[var(--page-ink)]">
          All builders widgets <ArrowRight16Regular aria-hidden />
        </Link>
      </div>
      <LiveScope>
        <div className="cat-grid">
          {LANDING_FEATURED.map((w) => (
            <div key={w.name} className={`cat-cell cat-${w.shape} kd-feat-cell`}>
              <CatalogTile w={w} open={open === w.name} onOpen={() => setOpen(w.name)} />
            </div>
          ))}
        </div>
      </LiveScope>
      <p className="mt-3 text-[12px] leading-[18px] text-[var(--page-ink-3)]">Sample numbers. {NOT_AFFILIATED}</p>
    </div>
  );
}

/** Five quick cards for the fan, everyday tools first, short names (each card lies on the one before), all static (no live readings, no brand logos). */
const FAN = ["Stopwatch", "Disk space", "FPS counter", "Viewer count", "Trip countdown"]
  .map((n) => WIDGET_CATALOG.find((w) => w.name === n))
  .filter((w): w is CatalogWidget => !!w);

/** "N widgets, see them all": a fan of tiles fading off, the whole panel a link to /widgets. */
export function SeeAll() {
  return (
    <Link href="/widgets" className="kd-seeall group mt-8 grid overflow-hidden rounded-[16px] md:mt-10 md:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)]">
      <span className="relative z-[1] flex flex-col justify-center gap-3 p-6 md:p-10">
        <span className="font-display text-[30px] font-medium leading-[1.08] tracking-[-0.025em] text-[var(--page-ink)] md:text-[40px]">
          <span className="tabular-nums">{CATALOG_TOTAL}</span> widgets, <span className="text-[var(--page-ink-2)]">see them all</span>
        </span>
        <span className="max-w-[46ch] text-[14.5px] leading-[22px] text-[var(--page-ink-2)]">
          {CATALOG_CATEGORIES.length} categories, from your clipboard, timers and screen time to weather, GitHub and crypto prices. {CATALOG_LAUNCH} are ready at launch.
        </span>
        <span className="kd-seeall-cta mt-2 inline-flex h-10 w-fit items-center gap-1.5 rounded-[12px] px-4 text-[14px] font-semibold">
          Browse the catalogue <ArrowRight16Regular aria-hidden className="kd-seeall-arrow" />
        </span>
      </span>
      <span className="kd-fan relative h-[188px] md:h-auto md:min-h-[260px]" aria-hidden>
        {FAN.map((w, i) => (
          <span key={w.name} className="kd-fan-card" style={{ "--i": i } as CSSProperties}>
            <span className="flex items-center gap-1.5">
              <MiniIcon name={w.name} className="cat-icon h-4 w-4 shrink-0" />
              <span className="truncate text-[12.5px] font-semibold leading-[16px] text-[var(--page-ink)]">{w.name}</span>
            </span>
            <span className="mt-auto flex min-w-0">
              <MiniBody name={w.name} z="s" />
            </span>
            <span className="text-[10.5px] font-semibold uppercase tracking-[0.07em] text-[var(--page-ink-3)]">{w.category}</span>
          </span>
        ))}
      </span>
    </Link>
  );
}
