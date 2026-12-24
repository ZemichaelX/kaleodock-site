import type { ReactNode } from "react";

/**
 * A control's name as a hidden line inside it, with its visible content hidden from
 * assistive tech (overnight round, accessibility). Use it in place of an aria-label when the
 * control shows text of its own (a time, a key, a state): an aria-label replaces that text,
 * so a speech user saying what they see ("21:27") wouldn't match it (WCAG 2.5.3, Label in
 * Name). The visible content keeps its layout (display: contents).
 */
export function Named({ name, children }: { name: string; children: ReactNode }) {
  return (
    <>
      <span className="sr-only">{name}</span>
      <span aria-hidden className="contents">
        {children}
      </span>
    </>
  );
}
