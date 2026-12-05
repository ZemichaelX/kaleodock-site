import type { Metadata } from "next";
import Link from "next/link";
import { PageShell } from "@/components/PageShell";
import { WidgetCatalog } from "@/components/sections/WidgetCatalog";
import { CATALOG_CATEGORIES, CATALOG_LAUNCH, CATALOG_TOTAL } from "@/lib/widgetCatalog";

const TITLE = "Widgets | Kaleo Dock";
const DESCRIPTION =
  `All ${CATALOG_TOTAL} Kaleo Dock widgets, ${CATALOG_LAUNCH} ready at launch. Everyday tools like timers, clipboard history and screen time, clocks, weather, music, gaming, crypto prices, and Builders widgets for GitHub, deploys, Docker and your Claude Code usage.`;

export const metadata: Metadata = {
  title: TITLE,
  description: DESCRIPTION,
  alternates: { canonical: "/widgets" },
  openGraph: { type: "website", url: "/widgets", siteName: "Kaleo Dock", title: TITLE, description: DESCRIPTION },
  twitter: { card: "summary_large_image", site: "@kaleodock", title: TITLE, description: DESCRIPTION },
};

/**
 * The full widget catalogue: a rail of groups and categories, search, a
 * launch switch and a masonry of real-size previews. Previews mount in
 * batches, so the page stays light.
 */
export default function WidgetsPage() {
  return (
    <PageShell>
      {/* PageShell's main is the site container (site-wrap): the heading, the rail and the grid start on its content edge. */}
      <div>
        <header className="mb-10 max-w-[68ch] md:mb-12">
          <h1 className="font-display text-[40px] font-medium leading-[1.05] tracking-[-0.025em] md:text-[56px]">Every widget</h1>
          <p className="mt-4 text-[16px] leading-[25px] text-[var(--page-ink-2)] md:text-[17px] md:leading-[27px]">
            {CATALOG_TOTAL} widgets in {CATALOG_CATEGORIES.length} categories: {CATALOG_LAUNCH} at launch, {CATALOG_TOTAL - CATALOG_LAUNCH} coming soon. Pick a category, or search
            by name, service or what it does. Open one to see its sizes and what it needs.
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
