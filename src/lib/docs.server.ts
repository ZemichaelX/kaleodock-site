import "server-only";
import fs from "node:fs";
import path from "node:path";
import { GUIDES, guideHref } from "@/content/docs";
import { slugify, type DocHeading, type GuideSummary, type SearchDoc, type SearchSection } from "@/lib/docs";
import { INSTALLER_URL } from "@/lib/launch";
import { SCENES, SCENE_COUNT } from "@/lib/scenes";
import { SUPPORT_EMAIL, installerFileName } from "@/lib/site";

/**
 * Round 25: the guides read as text, on the server at build time. The headings give the docs
 * nav its sections and the headings their ids (the guide's own h2 uses the same slug rule);
 * the text, split at each heading, is the client search's index. Nothing here ships to the
 * browser except the small index the pages pass to the search.
 */

const DIR = path.join(process.cwd(), "src", "content", "docs");

/** What the guides' own components (GuideParts.tsx) say, for the index. */
const COMPONENT_TEXT: Record<string, string> = {
  InstallerName: installerFileName(INSTALLER_URL),
  SupportEmail: SUPPORT_EMAIL,
  SceneRange: `Alt+1 to Alt+${SCENE_COUNT}`,
  SceneKeys: SCENES.map((s) => `Alt+${s.key} ${s.name}. ${s.line}`).join(" "),
  // The drawn SmartScreen box only repeats the steps above it.
  SmartScreen: "",
};

/** A guide's MDX as plain text: no code, tags or markdown; its own components as their words. */
function toText(src: string) {
  return src
    .replace(/^import .*$/gm, "")
    .replace(/^export const meta = \{[\s\S]*?^\};$/m, "")
    .replace(/<([A-Z]\w*)\s*\/>/g, (_, name: string) => COMPONENT_TEXT[name] ?? "")
    .replace(/<\/?[A-Za-z][^>]*>/g, "")
    .replace(/\[([^\]]+)\]\([^)]*\)/g, "$1")
    .replace(/(\*\*|__)(.+?)\1/g, "$2")
    .replace(/^\s*[-*]\s+/gm, "");
}

const squash = (s: string) => s.replace(/\s+/g, " ").trim();

type Parsed = { headings: DocHeading[]; sections: SearchSection[] };
const cache = new Map<string, Parsed>();

function parse(slug: string, title: string): Parsed {
  const hit = cache.get(slug);
  if (hit) return hit;
  const text = toText(fs.readFileSync(path.join(DIR, `${slug}.mdx`), "utf8"));
  const parts = text.split(/^## +(.+)$/m);
  const headings: DocHeading[] = [];
  const sections: SearchSection[] = [{ id: null, heading: title, text: squash(parts[0]) }];
  for (let i = 1; i < parts.length; i += 2) {
    const heading = squash(parts[i]);
    const id = slugify(heading);
    headings.push({ id, text: heading });
    sections.push({ id, heading, text: squash(parts[i + 1] ?? "") });
  }
  const out = { headings, sections };
  cache.set(slug, out);
  return out;
}

/** Every guide with its sections, for the docs nav and the landing page. */
export function guideSummaries(): GuideSummary[] {
  return GUIDES.map((g) => ({ ...g.meta, slug: g.slug, href: guideHref(g.slug), headings: parse(g.slug, g.meta.title).headings }));
}

/** The search index: titles, descriptions, and each section's heading and text. */
export function searchIndex(): SearchDoc[] {
  return GUIDES.map((g) => ({
    slug: g.slug,
    href: guideHref(g.slug),
    title: g.meta.title,
    description: g.meta.description,
    sections: parse(g.slug, g.meta.title).sections,
  }));
}
