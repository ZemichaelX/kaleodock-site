import type { Metadata } from "next";
import { RELEASES, releaseDate, type Release } from "@/content/changelog";
import { DocsPage } from "@/components/docs/DocsPage";
import { socialMeta } from "@/lib/site";

const TITLE = "Changelog | Kaleo Dock";
const DESCRIPTION = "Every release of Kaleo Dock, newest first.";

// KD-183: worked out at each render, not once per server process: the share image follows the
// price of now (lib/site.ts, shareImage) when the page is renewed after the price switch.
export function generateMetadata(): Metadata {
  return {
    title: TITLE,
    description: DESCRIPTION,
    alternates: { canonical: "/changelog" },
    ...socialMeta("/changelog", TITLE, DESCRIPTION),
  };
}

const KINDS = [
  { key: "new", label: "New", tone: "accent" },
  { key: "improved", label: "Improved", tone: "up" },
  { key: "fixed", label: "Fixed", tone: "plain" },
] as const;

/** Round 25: the changelog (Figma 661:56436 at 1440, 661:57048 at 390), from src/content/changelog.ts. */
export default function ChangelogPage() {
  return (
    <DocsPage tab="changelog" title="Changelog" chips={[{ text: "Updated with each release", strong: true }]}>
      <p className="doc-lead doc-lead-wide">Every release of Kaleo Dock, newest first. Updates are free for everyone with a license.</p>
      <ol className="cl-list">
        {RELEASES.map((r) => (
          <Entry key={r.version} r={r} />
        ))}
      </ol>
    </DocsPage>
  );
}

function Entry({ r }: { r: Release }) {
  return (
    <li className="cl-entry" aria-labelledby={`v${r.version}`}>
      <div className="cl-when">
        <h2 id={`v${r.version}`} className="cl-version">
          v{r.version}
        </h2>
        <p className="cl-date">{r.date ? <time dateTime={r.date}>{releaseDate(r)}</time> : releaseDate(r)}</p>
        {r.tag && <span className="doc-pill is-accent">{r.tag}</span>}
      </div>
      <div className="cl-what">
        {KINDS.map(({ key, label, tone }) => {
          const items = r[key];
          if (!items?.length) return null;
          return (
            <section key={key} className="cl-kind" aria-label={label}>
              <span className={`doc-pill is-${tone}`}>{label}</span>
              <ul className="cl-items">
                {items.map((t) => (
                  <li key={t}>{t}</li>
                ))}
              </ul>
            </section>
          );
        })}
      </div>
    </li>
  );
}
