import type { Metadata } from "next";
import { socialMeta } from "@/lib/site";
import { PageShell } from "@/components/PageShell";
import { WidgetsPage } from "@/components/sections/widgetsPage/WidgetsPage";
import { CATALOG_LAUNCH, CATALOG_TOTAL } from "@/lib/widgetCatalog";

const TITLE = "Widgets | Kaleo Dock";
// Search results show about 155 characters (visitor pass, 24 Dec): the count line first, then what's in it.
const DESCRIPTION = `${CATALOG_LAUNCH} Kaleo Dock widgets at launch, ${CATALOG_TOTAL} designed, each in three sizes, in the dock or on the desktop: timers, weather, music, gaming and GitHub.`;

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
