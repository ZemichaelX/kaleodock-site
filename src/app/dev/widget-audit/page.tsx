import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Audit } from "./Audit";
import { HeroAudit } from "./HeroAudit";

export const metadata: Metadata = { title: "Widget audit", robots: { index: false, follow: false } };

/** Decided per request, so WIDGET_AUDIT is read when the server runs, not at build. */
export const dynamic = "force-dynamic";

/**
 * Every catalogue widget at S, M and L in Light and Dark, on the same card the
 * /widgets page uses, for scripts/widget-spacing.mjs (round 16) and for review.
 * Development only: 404 in production unless WIDGET_AUDIT=1 (or WQ_SHEET=1) is
 * set when the server starts.
 *
 * Query: ?cat=Utilities (one category; comma separated for more), ?names=A,B,
 * ?migrated=1 (only widgets on the WidgetFrame), ?tone=light|dark, ?size=S|M|L,
 * ?index=1 (just the list of categories and names, as JSON in a <pre>),
 * ?accent=%23d8542f and ?accentDark=%23c6f24e (the Scene accent the Light and Dark cards use),
 * ?hero=1 (round 16: the hero's desk cards from kit/HeroDesk instead of the catalogue).
 */
export default async function WidgetAuditPage({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  if (process.env.NODE_ENV === "production" && process.env.WIDGET_AUDIT !== "1" && process.env.WQ_SHEET !== "1") notFound();
  const q = await searchParams;
  if (q.hero === "1") return <HeroAudit tone={q.tone} />;
  return <Audit cat={q.cat} names={q.names} migrated={q.migrated === "1"} tone={q.tone} size={q.size} index={q.index === "1"} accent={q.accent} accentDark={q.accentDark} />;
}
