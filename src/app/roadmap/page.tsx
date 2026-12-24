import type { Metadata } from "next";
import Link from "next/link";
import { REQUEST_WIDGET_HREF, ROADMAP, type RoadmapItem } from "@/content/roadmap";
import { AskCard } from "@/components/docs/DocsParts";
import { DocsPage } from "@/components/docs/DocsPage";
import { KitChats16, KitBulb16 } from "@/components/docs/icons";
import { SUPPORT_EMAIL, SUPPORT_MAILTO, socialMeta } from "@/lib/site";

const TITLE = "Roadmap | Kaleo Dock";
const DESCRIPTION = "What’s planned for Kaleo Dock after launch. No dates.";

// KD-183: worked out at each render, not once per server process: the share image follows the
// price of now (lib/site.ts, shareImage) when the page is renewed after the price switch.
export function generateMetadata(): Metadata {
  return {
    title: TITLE,
    description: DESCRIPTION,
    alternates: { canonical: "/roadmap" },
    ...socialMeta("/roadmap", TITLE, DESCRIPTION),
  };
}

/** Round 25: the roadmap (Figma 661:56605 at 1440, 661:57185 at 390), from src/content/roadmap.ts. */
export default function RoadmapPage() {
  return (
    <DocsPage tab="roadmap" title="Roadmap">
      <p className="doc-lead rm-lead">What’s planned after launch. There are no dates here: things ship when they’re ready, in free updates.</p>
      <div className="rm-groups">
        {ROADMAP.map((g) => (
          <section key={g.id} className={`rm-group is-${g.id}`} aria-labelledby={`rm-${g.id}`}>
            <h2 id={`rm-${g.id}`} className="rm-title">
              <span className="rm-dot" aria-hidden />
              {g.title}
            </h2>
            <p className="rm-line">{g.line}</p>
            <ul className="rm-items">
              {g.items.map((it) => (
                <li key={it.title}>
                  <Item it={it} />
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>
      <AskCard
        title="Missing something?"
        action={
          <Link href={REQUEST_WIDGET_HREF} className="ksite-btn t-button doc-ask-btn">
            <KitBulb16 aria-hidden />
            Request a widget
          </Link>
        }
      >
        Request a widget here, or use Send feedback in Kaleo Dock settings. You can also write to <a href={SUPPORT_MAILTO}>{SUPPORT_EMAIL}</a>.
      </AskCard>
    </DocsPage>
  );
}

function Item({ it }: { it: RoadmapItem }) {
  return (
    <article className="rm-item" aria-label={it.title}>
      <span className="doc-pill is-plain">{it.area}</span>
      <h3 className="rm-item-title">{it.title}</h3>
      <p className="rm-item-line">{it.description}</p>
      <span className="rm-rule" aria-hidden />
      {it.link === "request" ? (
        <Link href={REQUEST_WIDGET_HREF} className="rm-link">
          <KitBulb16 aria-hidden />
          Request a widget
        </Link>
      ) : (
        <a href={SUPPORT_MAILTO} className="rm-link">
          <KitChats16 aria-hidden />
          Send feedback
        </a>
      )}
    </article>
  );
}
