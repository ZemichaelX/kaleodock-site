import Link from "next/link";
import { Children, cloneElement, isValidElement, type CSSProperties, type ReactElement, type ReactNode } from "react";
import { BackToTop } from "@/components/BackToTop";
import { ClosingBand } from "@/components/ClosingBand";
import { LegalToc, type TocItem } from "@/components/LegalToc";
import { SiteFooter } from "@/components/SiteFooter";
import { TopNav } from "@/components/TopNav";
import { BLUR } from "@/lib/paintedBlur";
import { SCENE_BY_ID } from "@/lib/scenes";
import { tintVars } from "@/lib/tint";
import type { Tone } from "@/lib/tone";
import { SUPPORT_EMAIL, SUPPORT_MAILTO } from "@/lib/site";

/** Pages outside the desktop (legal, thanks) use the Focus scene's palette. */
const focus = SCENE_BY_ID.focus;
const vars = {
  "--accent": focus.accent,
  "--accent-ink": focus.accentInk,
  "--kd-accent-chip": focus.accentChip,
  "--kd-accent-on": focus.accentInk,
  // Round 25: the ink comes from the page's tone (data-tone, src/app/tone.css), tinted as the Focus page.
  ...tintVars(focus),
  "--page": focus.page,
  "--lx": 0,
  "--ly": 1,
  "--hlx": "50%",
  "--hly": "0%",
} as CSSProperties;

/**
 * Round 25 (Figma 660:55931): the Docs, Changelog and Roadmap pages wear the Desktop Scene's
 * accent, as the site does at rest (the Figma's blue tab and launch button).
 */
const desk = SCENE_BY_ID.desktop;
const deskVars = {
  ...vars,
  "--accent": desk.accent,
  "--accent-ink": desk.accentInk,
  "--kd-accent-chip": desk.accentChip,
  "--kd-accent-on": desk.accentInk,
} as CSSProperties;

/**
 * Every page outside the home page: the nav, the page, then the closing band
 * and the footer. `flush` drops main's container and top padding, for pages
 * that draw their own full-bleed header (the legal pages).
 */
export function PageShell({
  children,
  flush = false,
  band = true,
  page,
  palette = "focus",
  navTone = "light",
}: {
  children: ReactNode;
  flush?: boolean;
  /** The closing band above the footer (not on /thanks). */ band?: boolean;
  /** Marks the page for page-only styles (data-page). */ page?: string;
  /** The accent: Focus (legal pages, thanks) or the Desktop Scene's (docs). */ palette?: "focus" | "desktop";
  /** The nav's tone: the tone of the page's top at rest (a dark header: dark). */ navTone?: Tone;
}) {
  return (
    <div className="experience flex min-h-screen flex-col bg-[var(--page)] text-[var(--page-ink)]" data-tone="light" data-page={page} style={palette === "desktop" ? deskVars : vars}>
      <TopNav tone={navTone} />
      <main className={flush ? "flex-1" : "site-wrap is-bleed flex-1 pb-20 pt-[104px] md:pt-[120px]"}>{children}</main>
      {band && <ClosingBand />}
      <SiteFooter />
      <BackToTop />
    </div>
  );
}

/* ---------- Legal pages (round 14, Figma "Legal": 164:9, 164:282, 164:504) ---------- */

const LEGAL_PAGES = [
  { id: "terms", href: "/terms", label: "Terms" },
  { id: "privacy", href: "/privacy", label: "Privacy" },
  { id: "refund", href: "/refund", label: "Refund policy" },
] as const;
type LegalId = (typeof LEGAL_PAGES)[number]["id"];

/** The plain text of a heading's JSX (strings, numbers and nested elements). */
function textOf(node: ReactNode): string {
  if (typeof node === "string" || typeof node === "number") return String(node);
  if (Array.isArray(node)) return node.map(textOf).join("");
  if (isValidElement<{ children?: ReactNode }>(node)) return textOf(node.props.children);
  return "";
}

function slug(t: string) {
  return t
    .toLowerCase()
    .replace(/[’']/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

/**
 * Splits a legal page's body (a flat run of h2, p and ul) into numbered
 * sections, one per h2, and lists them for the table of contents. Done on the
 * server, so the numbers, ids and the contents are all in the first HTML.
 */
function toSections(children: ReactNode) {
  const toc: TocItem[] = [];
  const groups: { head: ReactElement<{ children?: ReactNode }>; body: ReactNode[] }[] = [];
  const lead: ReactNode[] = [];
  Children.toArray(children).forEach((child) => {
    if (isValidElement<{ children?: ReactNode }>(child) && child.type === "h2") groups.push({ head: child, body: [] });
    else (groups.at(-1)?.body ?? lead).push(child);
  });
  const sections = groups.map((g, i) => {
    const text = textOf(g.head.props.children);
    const id = slug(text);
    toc.push({ id, text });
    return (
      <section key={id} className="lgl-sec" aria-labelledby={id}>
        {cloneElement(
          g.head as ReactElement<{ id?: string; className?: string; children?: ReactNode }>,
          { id, className: "lgl-h" },
          <span className="lgl-n" aria-hidden>
            {i + 1}.
          </span>,
          <span>{g.head.props.children}</span>,
        )}
        <div className="lgl-sec-body">{g.body}</div>
      </section>
    );
  });
  return { toc, lead, sections };
}

/**
 * A legal page laid out as a document: a header on the pricing backdrop with
 * the three legal pages as tabs, then the contents beside the text (folded
 * above it on phones), the "In plain words" card, the numbered sections and a
 * card to write to us.
 */
export function LegalPage({
  page,
  title,
  updated,
  intro,
  summary,
  children,
}: {
  page: LegalId;
  title: string;
  updated: string;
  intro: ReactNode;
  /** In plain words, at the top. Leave out when the intro already is the short version. */
  summary?: ReactNode;
  children: ReactNode;
}) {
  const { toc, lead, sections } = toSections(children);
  return (
    <PageShell flush>
      <div className="lgl">
        <header className="lgl-head">
          {/* eslint-disable-next-line @next/next/no-img-element -- a pre-sized WebP export with its own blur placeholder */}
          <img
            className="lgl-head-art"
            src="/painted/backdrop/pricing.webp"
            alt=""
            aria-hidden
            width={1920}
            height={1200}
            decoding="async"
            fetchPriority="high"
            draggable={false}
            style={{ backgroundImage: `url("${BLUR.pricing}")` }}
          />
          <div className="lgl-head-in site-wrap is-bleed">
            <nav aria-label="Legal pages" className="lgl-tabs">
              {LEGAL_PAGES.map((p) => (
                <Link key={p.id} href={p.href} className={`lgl-tab ${p.id === page ? "is-on" : ""}`} aria-current={p.id === page ? "page" : undefined}>
                  {p.label}
                </Link>
              ))}
            </nav>
            <h1 className="t-hero lgl-title">{title}</h1>
            <p className="lgl-meta">
              <span className="lgl-chip is-strong">Last updated {updated}</span>
              <span className="lgl-chip">Draft</span>
            </p>
          </div>
        </header>

        <div className="lgl-main site-wrap is-bleed">
          <div className="lgl-grid">
            <LegalToc items={toc} />
            <article className="lgl-col">
              <div className="lgl-plain">
                <p className="lgl-plain-label">In plain words</p>
                <div className="lgl-plain-body">{summary ?? intro}</div>
              </div>
              {summary && <div className="lgl-intro">{intro}</div>}
              {lead}
              {sections}
              <aside className="lgl-write" aria-label="Write to us">
                <span className="lgl-write-icon" aria-hidden>
                  {/* Fluent UI System Icons, Mail Regular (the Figma Icon/Mail/16 at 20 px); inline, as this is a server component. */}
                  <svg width="20" height="20" viewBox="0 0 16 16" fill="currentColor" aria-hidden>
                    <path d="M2 6.04V11c0 1.1.9 2 2 2h8a2 2 0 0 0 2-2V5a2 2 0 0 0-2-2H4a2 2 0 0 0-2 2v1.04ZM4 4h8a1 1 0 0 1 1 1v.74L8 8.44 3 5.74V5a1 1 0 0 1 1-1Zm-1 2.88 4.76 2.56a.5.5 0 0 0 .48 0L13 6.88V11a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V6.88Z" />
                  </svg>
                </span>
                <div className="lgl-write-text">
                  <p className="lgl-write-label">Write to us</p>
                  <a href={SUPPORT_MAILTO} className="lgl-write-mail">
                    {SUPPORT_EMAIL}
                  </a>
                  <p className="lgl-write-note">
                    Payments, receipts and refunds: <a href="https://paddle.net">paddle.net</a>
                  </p>
                </div>
              </aside>
            </article>
          </div>
        </div>
      </div>
    </PageShell>
  );
}

/** Something the owner must confirm or fill in before launch. */
export function Todo({ children }: { children: ReactNode }) {
  return (
    <mark className="todo">
      <span className="sr-only">To confirm: </span>
      {children}
    </mark>
  );
}
