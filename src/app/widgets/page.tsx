import type { Metadata } from "next";
import { socialMeta } from "@/lib/site";
import { PageShell } from "@/components/PageShell";
import { WidgetsPage } from "@/components/sections/widgetsPage/WidgetsPage";
import { CATALOG_CATEGORIES, CATALOG_LAUNCH, CATALOG_TOTAL } from "@/lib/widgetCatalog";

const TITLE = "Widgets | Kaleo Dock";
const DESCRIPTION = `All ${CATALOG_TOTAL} Kaleo Dock widgets in ${CATALOG_CATEGORIES.length} categories, ${CATALOG_LAUNCH} ready at launch. Everyday tools like timers, clipboard history and screen time, clocks, weather, music, gaming, crypto prices, and Builders widgets for GitHub, deploys, Docker and your Claude Code usage.`;

export const metadata: Metadata = {
  title: TITLE,
  description: DESCRIPTION,
  alternates: { canonical: "/widgets" },
  ...socialMeta("/widgets", TITLE, DESCRIPTION),
};

/**
 * Every widget (Figma, Widgets - 1440 and 390): the header on the Code glass
 * wallpaper, a sticky filter bar, and one desk per category. Desks mount
 * their widgets as they near the screen.
 */
export default function Widgets() {
  return (
    <PageShell navTone="dark">
      <WidgetsPage />
    </PageShell>
  );
}
