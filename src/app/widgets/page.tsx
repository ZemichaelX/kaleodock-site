import type { Metadata } from "next";
import Link from "next/link";
import { PageShell } from "@/components/PageShell";
import { WidgetCatalog } from "@/components/sections/WidgetCatalog";
import { CATALOG_CATEGORIES, CATALOG_LAUNCH, CATALOG_TOTAL } from "@/lib/widgetCatalog";

export const metadata: Metadata = {
  title: "Widgets | Kaleo Dock",
  description: `All ${CATALOG_TOTAL} Kaleo Dock widgets, ${CATALOG_LAUNCH} ready at launch. Everyday tools like timers, clipboard history and screen time, clocks, weather, music, gaming, crypto prices, and Builders widgets for GitHub, deploys, Docker and your Claude Code usage.`,
  alternates: { canonical: "/widgets" },
};

/**
 * The full widget catalogue, one category at a time. Only the chosen
 * category's previews mount, so the page stays short and light.
 */
export default function WidgetsPage() {
  return (
    <PageShell>
      <div className="mx-auto max-w-[1440px]">
        <header className="mb-10 max-w-[68ch] md:mb-14">
          <h1 className="font-display text-[40px] font-medium leading-[1.05] tracking-[-0.025em] md:text-[56px]">Every widget</h1>
          <p className="mt-4 text-[16px] leading-[25px] text-[var(--page-ink-2)] md:text-[17px] md:leading-[27px]">
            {CATALOG_TOTAL} widgets in {CATALOG_CATEGORIES.length} categories: {CATALOG_LAUNCH} at launch, {CATALOG_TOTAL - CATALOG_LAUNCH} coming soon, more every month. Pick a
            category, or search by name or service.
          </p>
          <p className="mt-3 text-[14px] text-[var(--page-ink-2)]">
            <Link href="/#widgets" className="font-semibold text-[var(--page-ink)] underline decoration-[var(--page-line)] underline-offset-4 hover:decoration-[var(--accent)]">
              Try six of them live on the home page
            </Link>
          </p>
        </header>
        <WidgetCatalog />
      </div>
    </PageShell>
  );
}
