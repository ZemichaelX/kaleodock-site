import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Sheet } from "./Sheet";

export const metadata: Metadata = { title: "Widget contact sheet", robots: { index: false, follow: false } };

/** Decided per request, so WQ_SHEET is read when the server runs, not at build. */
export const dynamic = "force-dynamic";

/**
 * A contact sheet for design review: every widget at every size on one
 * Scene. Development only (404 in production unless WQ_SHEET=1 is set when
 * the server starts). Query: ?scene=focus|stream|...&part=six|dock|minis&cat=<category>, plus
 * phone=1 (174 x 136 cells) or unit=<px> (square cells, e.g. 128 for the home wall on phones).
 */
export default async function WidgetSheetPage({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  if (process.env.NODE_ENV === "production" && process.env.WQ_SHEET !== "1") notFound();
  const q = await searchParams;
  return <Sheet sceneId={q.scene ?? "focus"} part={q.part ?? "six"} cat={q.cat} phone={q.phone === "1"} unit={q.unit && Number(q.unit) >= 96 ? Number(q.unit) : undefined} />;
}
