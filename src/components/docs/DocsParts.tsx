import Link from "next/link";
import type { ReactNode } from "react";
import type { DocIconName } from "@/lib/docs";
import { SUPPORT_EMAIL, SUPPORT_MAILTO } from "@/lib/site";
import { ArrowRight16Regular, ChevronRight16Regular, DocIcon, Mail16Regular } from "./icons";

/* Round 25: the Docs' cards (Figma "Guide card" 660:55955, "Docs prev next" 660:56019) and the
   two ways to reach us under a page (Figma 661:57892 on the landing, 661:56364 in a guide). */

/**
 * A guide on the landing page. S is a row (icon, title and line, chevron), as every Figma
 * frame lays the landing out; L stacks them with "Read the guide".
 */
export function GuideCard({ href, icon, title, description, size = "S" }: { href: string; icon: DocIconName; title: string; description: string; size?: "L" | "S" }) {
  return (
    <Link href={href} className={`doc-card is-${size.toLowerCase()}`}>
      <span className="doc-card-icon">
        <DocIcon name={icon} />
      </span>
      <span className="doc-card-text">
        <span className="doc-card-title">{title}</span>
        <span className="doc-card-line">{description}</span>
      </span>
      {size === "L" ? (
        <span className="doc-card-more">
          Read the guide <ArrowRight16Regular aria-hidden />
        </span>
      ) : (
        <ChevronRight16Regular aria-hidden className="doc-card-chevron" />
      )}
    </Link>
  );
}

type Step = { href: string; title: string };

/** Previous and next at the end of a guide: side by side from 768, Next above Previous on phones. */
export function PrevNext({ prev, next }: { prev: Step; next: Step }) {
  return (
    <nav aria-label="More guides" className="doc-pn">
      <Link href={prev.href} className="doc-pn-card is-prev">
        <ArrowRight16Regular aria-hidden className="doc-pn-arrow" />
        <span className="doc-pn-text">
          <span className="doc-pn-dir">Previous</span>
          <span className="doc-pn-title">{prev.title}</span>
        </span>
      </Link>
      <Link href={next.href} className="doc-pn-card is-next">
        <span className="doc-pn-text">
          <span className="doc-pn-dir">Next</span>
          <span className="doc-pn-title">{next.title}</span>
        </span>
        <ArrowRight16Regular aria-hidden className="doc-pn-arrow" />
      </Link>
    </nav>
  );
}

/** Under a guide: the legal pages' "Write to us" card, worded for the docs. */
export function StillStuck() {
  return (
    <aside className="lgl-write" aria-label="Still stuck">
      <span className="lgl-write-icon" aria-hidden>
        <Mail16Regular className="doc-mail-20" />
      </span>
      <div className="lgl-write-text">
        <p className="lgl-write-label">Still stuck?</p>
        <a href={SUPPORT_MAILTO} className="lgl-write-mail">
          {SUPPORT_EMAIL}
        </a>
        <p className="lgl-write-note">Or use Send feedback in Kaleo Dock settings once it&rsquo;s running.</p>
      </div>
    </aside>
  );
}

/**
 * The wide card at the end of the landing page and the roadmap: a heading, a line and a Site
 * button. `icon` adds the mail tile on the left (the landing page).
 */
export function AskCard({ title, children, action, icon = false }: { title: string; children: ReactNode; action: ReactNode; icon?: boolean }) {
  return (
    <aside className={`doc-ask ${icon ? "has-icon" : ""}`} aria-label={title}>
      {icon && (
        <span className="lgl-write-icon doc-ask-icon" aria-hidden>
          <Mail16Regular className="doc-mail-20" />
        </span>
      )}
      <div className="doc-ask-text">
        <h2 className="doc-ask-title">{title}</h2>
        <p className="doc-ask-line">{children}</p>
      </div>
      <div className="doc-ask-action">{action}</div>
    </aside>
  );
}
