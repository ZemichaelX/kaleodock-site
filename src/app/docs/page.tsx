import type { Metadata } from "next";
import { LATEST_VERSION } from "@/content/changelog";
import { AskCard, GuideCard } from "@/components/docs/DocsParts";
import { DocsPage } from "@/components/docs/DocsPage";
import { DocsSearch } from "@/components/docs/DocsSearch";
import { KitMail16 } from "@/components/docs/icons";
import { guideSummaries, searchIndex } from "@/lib/docs.server";
import { GUIDE_GROUPS } from "@/lib/docs";
import { SUPPORT_EMAIL, SUPPORT_MAILTO, socialMeta } from "@/lib/site";

const TITLE = "Docs | Kaleo Dock";
const DESCRIPTION = "Short guides for setting up Kaleo Dock and getting the most from it.";

// KD-183: worked out at each render, not once per server process: the share image follows the
// price of now (lib/site.ts, shareImage) when the page is renewed after the price switch.
export function generateMetadata(): Metadata {
  return {
    title: TITLE,
    description: DESCRIPTION,
    alternates: { canonical: "/docs" },
    ...socialMeta("/docs", TITLE, DESCRIPTION),
  };
}

/** Round 25: the Docs landing (Figma 661:56098 at 1440, 673:56918 at 1280, 661:56774 at 390). */
export default function DocsLanding() {
  const guides = guideSummaries();
  const groups = [
    ...GUIDE_GROUPS.map((g) => ({ id: g.id, title: g.title, cards: guides.filter((x) => x.group === g.id).map((x) => ({ href: x.href, icon: x.icon, title: x.title, description: x.description })) })),
    {
      id: "news",
      title: "What’s new and what’s next",
      cards: [
        { href: "/changelog", icon: "history" as const, title: "Changelog", description: `What changed in each version, starting with ${LATEST_VERSION}.` },
        { href: "/roadmap", icon: "flag" as const, title: "Roadmap", description: "What’s planned after launch. No dates." },
      ],
    },
  ];
  return (
    <DocsPage
      tab="docs"
      title="Docs"
      chips={[
        { text: `${guides.length} guides`, strong: true },
        { text: `For Kaleo Dock ${LATEST_VERSION}` },
      ]}
    >
      <div className="doc-intro">
        <p className="doc-lead">Short guides for setting up Kaleo Dock and getting the most from it. Each one takes a few minutes.</p>
        <DocsSearch index={searchIndex()} className="doc-intro-search" />
      </div>
      <div className="doc-groups">
        {groups.map((g) => (
          <section key={g.id} className="doc-group" aria-labelledby={`group-${g.id}`}>
            <h2 id={`group-${g.id}`} className="t-h3 doc-group-title">
              {g.title}
            </h2>
            <ul className="doc-group-list">
              {g.cards.map((c) => (
                <li key={c.href}>
                  <GuideCard {...c} />
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>
      <AskCard
        icon
        title="Can’t find your answer?"
        action={
          <a href={SUPPORT_MAILTO} className="ksite-btn t-button doc-ask-btn">
            <KitMail16 aria-hidden />
            Email support
          </a>
        }
      >
        Write to <a href={SUPPORT_MAILTO}>{SUPPORT_EMAIL}</a>, or use Send feedback in Kaleo Dock settings.
      </AskCard>
    </DocsPage>
  );
}
