import Link from "next/link";
import { isValidElement, type ComponentPropsWithoutRef, type ReactNode } from "react";
import type { MDXComponents } from "mdx/types";
import { slugify } from "@/lib/docs";
import { INSTALLER_URL } from "@/lib/launch";
import { SCENES, SCENE_COUNT } from "@/lib/scenes";
import { SUPPORT_EMAIL, SUPPORT_MAILTO, installerFileName } from "@/lib/site";

/**
 * Round 25: what a guide's MDX renders with (Figma "Docs guide - 1440", 661:56300). The
 * headings are the legal pages' numbered H3s (the number is a CSS counter), lists use the
 * legal pages' dots, and the guides' own components read their facts from the code
 * (the installer's name, the Scene keys, the support address) instead of typing them.
 * docs.server.ts knows these components' words for the search index.
 */

/** The plain text of a heading's children. */
function textOf(node: ReactNode): string {
  if (typeof node === "string" || typeof node === "number") return String(node);
  if (Array.isArray(node)) return node.map(textOf).join("");
  if (isValidElement<{ children?: ReactNode }>(node)) return textOf(node.props.children);
  return "";
}

function H2({ children }: { children?: ReactNode }) {
  return (
    <h2 id={slugify(textOf(children))} className="lgl-h doc-h">
      <span>{children}</span>
    </h2>
  );
}

function A({ href = "", children, ...rest }: ComponentPropsWithoutRef<"a">) {
  if (href.startsWith("/")) {
    return (
      <Link href={href} {...rest}>
        {children}
      </Link>
    );
  }
  return (
    <a href={href} {...rest}>
      {children}
    </a>
  );
}

/** "In plain words": the legal pages' soft accent card, at the top of a guide. */
function Plain({ children }: { children?: ReactNode }) {
  return (
    <div className="lgl-plain doc-plain">
      <p className="lgl-plain-label">In plain words</p>
      <div className="lgl-plain-body">{children}</div>
    </div>
  );
}

function InstallerName() {
  return <>{installerFileName(INSTALLER_URL)}</>;
}

function SupportEmail() {
  return <a href={SUPPORT_MAILTO}>{SUPPORT_EMAIL}</a>;
}

/** "Alt+1 to Alt+7", from the number of Scenes. */
function SceneRange() {
  return <>Alt+1 to Alt+{SCENE_COUNT}</>;
}

/** Every Scene with its key and its line, from src/lib/scenes.ts. */
function SceneKeys() {
  return (
    <ul className="doc-keys">
      {SCENES.map((s) => (
        <li key={s.id}>
          <kbd className="doc-kbd">Alt+{s.key}</kbd>
          <span>
            <strong>{s.name}</strong> <span className="doc-keys-line">{s.line}</span>
          </span>
        </li>
      ))}
    </ul>
  );
}

/**
 * The two SmartScreen boxes, drawn the way /thanks draws them (globals.css .thx-ss): More info,
 * then Run anyway. A picture of the steps above it, so it is hidden from screen readers.
 */
function SmartScreen() {
  return (
    <div className="doc-ss" aria-hidden>
      <div className="thx-ss">
        <p className="thx-ss-title">Windows protected your PC</p>
        <span className="thx-ss-line" style={{ width: 220 }} />
        <span className="thx-ss-line" style={{ width: 170 }} />
        <span className="thx-ss-link">More info</span>
        <span className="thx-ss-btns">
          <span className="thx-ss-btn">Don&rsquo;t run</span>
        </span>
      </div>
      <div className="thx-ss">
        <p className="thx-ss-title">Windows protected your PC</p>
        <p className="thx-ss-meta">
          App: {installerFileName(INSTALLER_URL)}
          <br />
          Publisher: Unknown publisher
        </p>
        <span className="thx-ss-btns">
          <span className="thx-ss-btn is-on">Run anyway</span>
          <span className="thx-ss-btn">Don&rsquo;t run</span>
        </span>
      </div>
    </div>
  );
}

export const GUIDE_COMPONENTS: MDXComponents = { h2: H2, a: A, Plain, InstallerName, SupportEmail, SceneRange, SceneKeys, SmartScreen };
