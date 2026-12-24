import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { LATEST_VERSION } from "@/content/changelog";
import { GUIDES, guideHref } from "@/content/docs";
import { DocsNav } from "@/components/docs/DocsNav";
import { PrevNext, StillStuck } from "@/components/docs/DocsParts";
import { DocsPage } from "@/components/docs/DocsPage";
import { DocsSearch } from "@/components/docs/DocsSearch";
import { GUIDE_COMPONENTS } from "@/components/docs/GuideParts";
import { guideSummaries, searchIndex } from "@/lib/docs.server";
import { socialMeta } from "@/lib/site";

type Props = { params: Promise<{ guide: string }> };

/** Every guide is built at build time; any other /docs/<name> is a 404. */
export function generateStaticParams() {
  return GUIDES.map((g) => ({ guide: g.slug }));
}
export const dynamicParams = false;

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { guide } = await params;
  const g = GUIDES.find((x) => x.slug === guide);
  if (!g) return {};
  const title = `${g.meta.title} | Kaleo Dock Docs`;
  return {
    title,
    description: g.meta.description,
    alternates: { canonical: guideHref(g.slug) },
    ...socialMeta(guideHref(g.slug), title, g.meta.description),
  };
}

/** Round 25: one guide (Figma "Docs guide - 1440" 661:56267, "Docs guide - 390" 661:56911). */
export default async function GuidePage({ params }: Props) {
  const { guide } = await params;
  const i = GUIDES.findIndex((x) => x.slug === guide);
  if (i < 0) notFound();
  const { meta, Body } = GUIDES[i];
  const all = { href: "/docs", title: "All guides" };
  const prev = i > 0 ? { href: guideHref(GUIDES[i - 1].slug), title: GUIDES[i - 1].meta.title } : all;
  const next = i < GUIDES.length - 1 ? { href: guideHref(GUIDES[i + 1].slug), title: GUIDES[i + 1].meta.title } : all;
  return (
    <DocsPage
      tab="docs"
      title={meta.title}
      chips={[
        { text: `Guide ${i + 1} of ${GUIDES.length}`, strong: true },
        { text: `For Kaleo Dock ${LATEST_VERSION}` },
      ]}
    >
      <div className="lgl-grid doc-grid">
        <div className="doc-side" data-lenis-prevent>
          <DocsSearch index={searchIndex()} />
          <DocsNav guides={guideSummaries().map(({ slug, href, title, icon, headings }) => ({ slug, href, title, icon, headings }))} current={guide} />
        </div>
        <article className="lgl-col doc-col">
          <div className="doc-body">
            <Body components={GUIDE_COMPONENTS} />
          </div>
          <StillStuck />
          <PrevNext prev={prev} next={next} />
        </article>
      </div>
    </DocsPage>
  );
}
